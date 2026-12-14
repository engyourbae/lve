// Stage 10 R5 — profil performa (renderer perangkat lunak). Pemakaian:
//   LVE_CHROME_EXE=/opt/google/chrome/chrome node tools/profile-r5.mjs [perf|fx|boot|leak] [--out hasil.json]
// Membutuhkan `npm run build` lebih dulu (memakai vite preview di port 4174). Angka FPS di sini BUKAN angka HP.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const mode = process.argv[2] ?? 'perf';
const outIdx = process.argv.indexOf('--out');
const out = outIdx > 0 ? process.argv[outIdx + 1] : null;
const PORT = 4174;
const exe = process.env.LVE_CHROME_EXE;

const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-srv.pid); } catch { /* sudah mati */ } };
process.on('exit', stop);
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/lve/`)).ok) break; } catch { /* belum siap */ } await new Promise((r) => setTimeout(r, 250)); }

const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 350 }, hasTouch: true });
const page = await ctx.newPage();
await page.addInitScript(() => {
  const levels = {}; for (let i = 1; i <= 7; i++) levels[`1-${i}`] = { stars: 3 };
  const plants = ['suryasprout', 'barabiji', 'pakuperisai', 'embunmadu', 'akarjerat', 'petirpandan', 'meriamnangka', 'kabutmelati', 'rotanranger', 'lutio'];
  const zombies = ['abdul', 'udin', 'budi', 'joko', 'siti', 'roni', 'dedi', 'agus', 'tono', 'pakrt', 'bangjago', 'boskampung'];
  const lv = []; for (const c of [1, 2]) for (let i = 1; i <= 7; i++) lv.push(`level:${c}-${i}`);
  if (!localStorage.getItem('lve.progress.v1')) localStorage.setItem('lve.progress.v1', JSON.stringify({ v: 1, levels, seen: [...plants.map((x) => `plant:${x}`), ...zombies.map((x) => `zombie:${x}`), ...lv] }));
  // hitung draw call WebGL per frame
  window.__dc = { total: 0, frames: 0 };
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
    for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const o = C.prototype[fn]; if (!o) continue;
      C.prototype[fn] = function (...a) { window.__dc.total++; return o.apply(this, a); };
    }
  }
});

async function startLevel(query, envName = /Hujan/) {
  await page.goto(`http://localhost:${PORT}/lve/${query}`);
  await page.getByRole('button', { name: /Main · Adventure/ }).click();
  await page.locator('.stage-card').filter({ hasText: envName }).first().click();
  await page.getByRole('button', { name: 'Pilih kartu' }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  const skip = page.getByRole('button', { name: 'Lewati' });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('canvas').waitFor();
}

const result = { mode, chrome: browser.version() };
const gl = await (async () => { const p = await ctx.newPage(); await p.goto('about:blank'); const r = await p.evaluate(() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return 'tanpa WebGL'; const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'tidak diketahui'; }); await p.close(); return r; })();
result.glRenderer = gl;

const cdp = await ctx.newCDPSession(page);

if (mode === 'boot') {
  // waktu muat awal: navigasi → judul interaktif; lalu mulai level → canvas ada (termasuk BootScene.create)
  const runs = [];
  for (let i = 0; i < 5; i++) {
    const c = await browser.newContext({ viewport: { width: 844, height: 350 } });
    const p = await c.newPage();
    const t0 = Date.now();
    await p.goto(`http://localhost:${PORT}/lve/`, { waitUntil: 'load' });
    await p.getByRole('button', { name: /Main · Adventure/ }).waitFor();
    const title = Date.now() - t0;
    const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, transfer: performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0), scripts: performance.getEntriesByType('resource').filter((r) => r.initiatorType === 'script' || r.name.endsWith('.js')).map((r) => r.name.split('/').pop()) }; });
    runs.push({ titleMs: title, ...nav });
    await c.close();
  }
  result.titleRuns = runs;
  // BootScene.create (tekstur dari kode): ukur lewat profil CPU saat mulai level dari awal
  await page.addInitScript(() => { window.__t = {}; });
  await startLevel('?qa=perf');
  await page.waitForTimeout(500);
  result.resources = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => ({ n: r.name.split('/').pop(), kb: +(r.transferSize / 1024).toFixed(1) })).filter((r) => r.n.endsWith('.js') || r.n.endsWith('.css')));
  result.boot = await page.evaluate(() => (window.__lveQa?.boot ? window.__lveQa.boot() : null));
} else if (mode === 'leak') {
  // 20× mulai level → keluar ke menu. Setelah tiap 5 putaran: heap JS (setelah GC), simpul DOM, pendengar peristiwa, jumlah kanvas.
  await page.goto(`http://localhost:${PORT}/lve/?qa=perf`);
  const snap = async (label) => {
    await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
    const heap = await page.evaluate(() => performance.memory.usedJSHeapSize / 1048576);
    const dom = await cdp.send('Memory.getDOMCounters');
    return { putaran: label, heapMB: +heap.toFixed(2), simpulDOM: dom.nodes, pendengar: dom.jsEventListeners, kanvas: await page.locator('canvas').count() };
  };
  const round = async () => {
    await page.getByRole('button', { name: /Main · Adventure/ }).click();
    await page.locator('.stage-card').filter({ hasText: /Hujan/ }).first().click();
    await page.getByRole('button', { name: 'Pilih kartu' }).click();
    await page.getByRole('button', { name: 'Mulai', exact: true }).click();
    const skip = page.getByRole('button', { name: 'Lewati' });
    if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.locator('canvas').waitFor();
    await page.waitForTimeout(900);
    await page.getByRole('button', { name: 'Jeda permainan' }).click();
    await page.getByRole('button', { name: 'Keluar ke menu' }).click();
    await page.getByRole('button', { name: 'Keluar', exact: true }).click();
    await page.getByRole('button', { name: /Main · Adventure/ }).waitFor();
  };
  await round(); // pemanasan (modul, cache latar, tekstur kode dibuat sekali)
  result.snapshots = [await snap(1)];
  for (let i = 2; i <= 21; i++) { await round(); if (i % 5 === 1) result.snapshots.push(await snap(i)); }
  const first = result.snapshots[0], last = result.snapshots[result.snapshots.length - 1];
  result.selisih = { heapMB: +(last.heapMB - first.heapMB).toFixed(2), simpulDOM: last.simpulDOM - first.simpulDOM, pendengar: last.pendengar - first.pendengar, kanvas: last.kanvas - first.kanvas };
} else if (mode === 'layers') {
  // Biaya per lapisan: sembunyikan satu lapisan lalu ukur FPS (renderer perangkat lunak → fill-rate/overdraw terlihat jelas).
  const qa = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : 'perf';
  await startLevel(`?qa=${qa}`);
  await page.waitForTimeout(1200);
  const fps = (ms) => page.evaluate((ms) => new Promise((resolve) => { let n = 0; const t0 = performance.now(); const tick = (t) => { n++; if (t - t0 >= ms) resolve((n * 1000) / (t - t0)); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }), ms);
  const hide = (expr, vis) => page.evaluate(([expr, vis]) => { const sc = window.__lveQa.scene; const get = new Function('sc', `return ${expr}`); const v = get(sc); const arr = Array.isArray(v) ? v : [v]; arr.forEach((o) => o && o.setVisible && o.setVisible(vis)); return arr.length; }, [expr, vis]);
  const layers = {
    'latar (bg)': 'sc.bg', 'awan': 'sc.clouds', 'bayangan awan': 'sc.shadows', 'cuaca (hujan)': 'sc.weather.ps.map((p)=>p.img)', 'riak': 'sc.ripples.rs.map((r)=>r.img)',
    'tanaman': '[...sc.world.plants.values()].flatMap((a)=>[a.sprite,a.shadow])', 'zombie': '[...sc.world.zombies.values()].flatMap((a)=>[a.sprite,a.shadow])',
    'Graphics (hl,bars,marks,laneGlow)': '[sc.hl, sc.world.bars, sc.world.marks, sc.world.laneGlow]', 'pool partikel': 'sc.fx.ps.map((p)=>p.img)'
  };
  result.base = +(await fps(3000)).toFixed(1);
  result.layers = {};
  for (const [name, expr] of Object.entries(layers)) {
    let n = 0; try { n = await hide(expr, false); } catch (e) { result.layers[name] = 'gagal: ' + e.message.slice(0, 60); continue; }
    result.layers[name] = { objek: n, fpsTanpaLapisan: +(await fps(2500)).toFixed(1) };
    // pulihkan, kecuali Graphics yang digambar ulang tiap frame
    await hide(expr, true);
  }
  result.stats = await page.evaluate(() => window.__lveQa.stats());
} else if (mode === 'floor') {
  // Lantai FPS sandbox: judul (tanpa game), game ditidurkan (hanya DOM), HUD disembunyikan, kanvas disembunyikan.
  const fps = (ms) => page.evaluate((ms) => new Promise((resolve) => { let n = 0; const t0 = performance.now(); const tick = (t) => { n++; if (t - t0 >= ms) resolve((n * 1000) / (t - t0)); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }), ms);
  await page.goto(`http://localhost:${PORT}/lve/`);
  await page.getByRole('button', { name: /Main · Adventure/ }).waitFor();
  result.title = +(await fps(2500)).toFixed(1);
  await startLevel('?qa=perf'); await page.waitForTimeout(1200);
  result.game = +(await fps(3000)).toFixed(1);
  await page.evaluate(() => window.__lveQa.scene.sys.game.loop.sleep());
  result.gameSleeping = +(await fps(2500)).toFixed(1);
  await page.evaluate(() => window.__lveQa.scene.sys.game.loop.wake());
  await page.waitForTimeout(500);
  result.gameAgain = +(await fps(3000)).toFixed(1);
  await page.addStyleTag({ content: '#app > *:not(:has(canvas)):not(:has(> canvas)) { visibility:hidden !important }' });
  result.hudHiddenCss = +(await fps(2500)).toFixed(1);
  result.domInfo = await page.evaluate(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return { canvas: [c.width, c.height, r.width, r.height], dpr: devicePixelRatio, domNodes: document.querySelectorAll('*').length, anims: document.getAnimations().length, animNames: [...new Set(document.getAnimations().map((a) => a.animationName || a.constructor.name))] }; });
} else {
  await startLevel(`?qa=${mode}`, mode === 'fx' ? /Hujan/ : /Hujan/);
  await page.waitForTimeout(1500);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await page.evaluate(() => { window.__dc.total = 0; });
  await cdp.send('Profiler.start');
  const m = await page.evaluate(() => new Promise((resolve) => {
    let n = 0; const t0 = performance.now(); const frameTimes = []; let last = t0; let maxP = 0;
    const tick = (t) => { n++; frameTimes.push(t - last); last = t; const q = window.__lveQa; if (q) maxP = Math.max(maxP, q.particles()); if (t - t0 >= 6000) resolve({ fps: (n * 1000) / (t - t0), frames: n, dc: window.__dc.total, maxParticles: maxP, ft: frameTimes.slice(1) }); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
  const { profile } = await cdp.send('Profiler.stop');
  const ft = m.ft.sort((a, b) => a - b);
  result.fps = +m.fps.toFixed(1); result.drawCallsPerFrame = +(m.dc / m.frames).toFixed(1); result.maxParticles = m.maxParticles;
  result.frameMs = { p50: +ft[Math.floor(ft.length * 0.5)].toFixed(1), p95: +ft[Math.floor(ft.length * 0.95)].toFixed(1), max: +ft[ft.length - 1].toFixed(1) };
  // agregasi waktu sendiri per fungsi
  const byId = new Map(profile.nodes.map((n) => [n.id, n])); const self = new Map();
  const dts = profile.timeDeltas; profile.samples.forEach((id, i) => { const n = byId.get(id); const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + (dts[i] ?? 0)); });
  const total = [...self.values()].reduce((a, b) => a + b, 0);
  result.topSelf = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${(v / total * 100).toFixed(1)}%  ${k}`);
  result.stats = await page.evaluate(() => (window.__lveQa?.stats ? window.__lveQa.stats() : null));
}

stop();
await browser.close();
const json = JSON.stringify(result, null, 2);
console.log(json);
if (out) writeFileSync(out, json);
process.exit(0);
