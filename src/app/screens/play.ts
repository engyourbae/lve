import { guardOrientation } from '../ui/orientation';
import { hudTopFor } from '../../game/systems/layout';
import { openEncyclopedia } from '../ui/encyclopedia';
import type Phaser from 'phaser';
import { PLANTS, type PlantId } from '../../game/data/plants';
import { plantCooldown } from '../../game/data/combat';
import { LEVELS, type LevelDef } from '../../game/data/levels';
import { SURVIVAL, isSurvival } from '../../game/data/survival';
import { CHALLENGES, CHALLENGE_BY_ID, challengeLevel, ruleText, starsForChallenge } from '../../game/data/challenges';
import { GameSession } from '../../game/session';
import type { GameEvent } from '../../game/sim/types';
import { auditSprites, spriteDataUrl } from '../../game/art/sprites';
import type { AppCtx, PlayRun, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { confirmDialog, openDialog, type DialogHandle } from '../ui/dialog';
import { PlantCard } from '../ui/PlantCard';
import { Toast } from '../ui/Toast';
import { applyQaScenario, qaName } from '../qa';
import { resultCast } from '../ui/npcView';
import { NPC_LINES } from '../../game/data/npcs';
import { SfxEngine, sfxForEvent, STINGER_MS } from '../../game/audio/sfx';
import { MusicEngine, type MusicId } from '../../game/audio/music';
import { icon, starRow, type IconName } from '../ui/icons';

let tutorialSeen = false;

const TUTORIAL = [
  { art: 'suryasprout', title: 'Kumpulkan Sun', text: 'Sun jatuh dari langit dan dihasilkan SuryaSprout. Ketuk atau klik Sun untuk mengambilnya (atau tekan S untuk mengambil semuanya). Sun yang dibiarkan akan menghilang.' },
  { art: 'barabiji', title: 'Pilih kartu & tanam', text: 'Sentuh kartu di bar kiri atas atau tekan angka 1–8, lalu pilih petak. Hijau = boleh ditanam, merah = terisi. Setiap kartu punya harga Sun dan cooldown.' },
  { art: 'abdul', title: 'Zombie datang dari kanan', text: 'Zombie berjalan di lajurnya menuju rumah Wak We. Penembak hanya menembak lajurnya sendiri; zombie memakan tanaman yang menghalangi.' },
  { art: 'pakuperisai', title: 'Gerobak pengaman & sekop', text: 'Tiap lajur punya satu gerobak pengaman di rumah: sekali pakai, menyapu bersih lajur itu. Jika zombie lolos tanpa gerobak, kamu kalah. Tombol Cabut (X) mengembalikan 50% Sun.' }
] as const;

export function showTutorial(onDone?: () => void): void {
  let i = 0;
  const art = h('div', { class: 'step-art' });
  const text = h('p', {});
  const dots = h('p', { class: 'settings__note', 'aria-live': 'polite' });
  const body = h('div', { style: 'display:grid;gap:12px' }, art, text, dots);
  const render = () => {
    const s = TUTORIAL[i]!;
    art.replaceChildren(img(spriteDataUrl(s.art === 'abdul' ? 'zombie' : 'plant', s.art), ''));
    text.textContent = s.text;
    dots.textContent = `Langkah ${i + 1} dari ${TUTORIAL.length}: ${s.title}`;
  };
  render();
  const dlg = openDialog({
    title: 'Cara Bermain', body, onClose: onDone,
    actions: [
      { label: 'Lewati', kind: 'ghost' },
      { label: 'Kembali', keepOpen: true, onClick: () => { i = Math.max(0, i - 1); render(); } },
      { label: 'Lanjut', kind: 'primary', keepOpen: true, autofocus: true, onClick: () => { if (i >= TUTORIAL.length - 1) dlg.close(); else { i++; render(); } } }
    ]
  });
}

export const newSeed = (): number => ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
export const fmtTime = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function playScreen(ctx: AppCtx, run: PlayRun): ScreenInstance {
  const { level, stage, map: MAP } = run;
  const store = ctx.shell.store;
  const session = new GameSession(stage, MAP, newSeed(), { reducedMotion: store.get().reducedMotion, screenShake: store.get().screenShake });
  const offStore = store.subscribe((s) => session.patch({ reducedMotion: s.reducedMotion, screenShake: s.screenShake }));
  const toast = new Toast();
  let game: Phaser.Game | undefined;
  let destroyed = false;
  let dialog: DialogHandle | null = null;
  let endTimer = 0, bannerTimer = 0, shortTimer = 0;
  const sim = () => session.sim;
  const survival = isSurvival(level);
  /** Skor Survival dicatat sekali per percobaan (kalah, keluar ke menu, atau ulang). */
  let committedAttempt = -1;
  function commitScore(): boolean {
    if (!survival || committedAttempt === session.attempts) return false;
    committedAttempt = session.attempts;
    const s = sim();
    return ctx.shell.progress.survival(level.stageId, { waves: s.wavesCompleted, kills: s.stats.zombiesDefeated });
  }
  // Audio dasar: AudioContext baru dibuat saat gestur pertama (aturan autoplay browser mobile)
  const sfx = new SfxEngine();
  const music = new MusicEngine();
  const trackId = (stage.env.bossArena ? 'boss' : stage.env.id) as MusicId;
  music.play(trackId);
  const applyAudio = () => { const st = store.get(); sfx.setLevels(st.masterVolume, st.sfxVolume, st.muted); music.setLevels(st.masterVolume, st.musicVolume, st.muted); };
  applyAudio();
  const offAudio = store.subscribe(() => applyAudio());
  const unlockAudio = () => { const a = sfx.unlock(), b = music.unlock(); if (a || b) applyAudio(); };
  const onVis = () => { sfx.setHidden(document.hidden); music.setHidden(document.hidden); };
  const offDuck = session.on('change', (st) => music.setPaused(st.paused));

  // ===== HUD =====
  const sunVal = h('span', { class: 'hud__sun-value' }, String(sim().sun));
  const sunBox = h('div', { class: 'hud__sun', role: 'status', 'aria-label': `Sun ${sim().sun}` }, h('span', { class: 'hud__sun-icon', 'aria-hidden': 'true' }, icon('sun')), sunVal);
  const waveBar = h('i', { style: '--v:0%' });
  const waveLabel = (): string => (survival ? `${sim().wavesStarted} · ${sim().stats.zombiesDefeated} zombie` : `${sim().wavesStarted} / ${sim().totalWaves}`);
  const waveText = h('span', {}, waveLabel());
  const total = Math.max(1, sim().totalWaves);
  const flags = survival ? [h('b', { class: 'flag', title: 'Gelombang besar berikutnya', style: '--p:100%' })] : MAP.waves.map((w, i) => (w.big ? h('b', { class: 'flag', title: 'Gelombang besar', style: `--p:${((i + 1) / total) * 100}%` }) : null)).filter((x): x is HTMLElement => x !== null);
  const waveMeter = h('div', { class: 'meter meter--wave', role: 'progressbar', 'aria-label': survival ? 'Menuju gelombang besar berikutnya' : 'Gelombang dimulai', 'aria-valuemin': '0', 'aria-valuemax': String(survival ? SURVIVAL.bigEvery : sim().totalWaves), 'aria-valuenow': '0' }, waveBar, ...flags);
  const guardBar = h('i', { style: '--v:100%' });
  const guardText = h('span', {}, '5 / 5');
  const guardMeter = h('div', { class: 'meter meter--house', role: 'progressbar', 'aria-label': 'Gerobak pengaman tersisa', 'aria-valuemin': '0', 'aria-valuemax': '5', 'aria-valuenow': '5' }, guardBar);
  const pips = Array.from({ length: 5 }, () => h('i', {}));
  const threat = h('div', { class: 'threat', role: 'img', 'aria-label': 'Ancaman per lajur: aman' }, ...pips);
  const pauseBtn = button('', () => { if (session.state.paused && !dialog) session.setPaused(false); else pause(); }, 'hud__pause', { 'aria-label': 'Jeda permainan', title: 'Jeda (P)' });
  const pauseLbl = h('span', { class: 'btn__lbl' }, 'Jeda');
  pauseBtn.append(icon('pause'), pauseLbl);
  // Bar progres level (kanan bawah): pengaman + ancaman + gelombang dengan penanda gelombang besar
  const progress = h('footer', { class: 'progress', 'aria-label': 'Status permainan' },
    h('span', { class: 'progress__group' }, h('span', { class: 'progress__label' }, icon('cart'), 'Pengaman ', guardText), guardMeter),
    h('span', { class: 'progress__group progress__group--threat' }, h('span', { class: 'progress__label' }, icon('zombie'), 'Ancaman'), threat),
    h('span', { class: 'progress__group progress__group--wave' }, h('span', { class: 'progress__label' }, icon('flag'), 'Gelombang ', waveText), waveMeter));

  let lastThreat = '';
  function syncHud(): void {
    const s = sim();
    sunVal.textContent = String(s.sun);
    sunBox.setAttribute('aria-label', `Sun ${s.sun}`);
    waveText.textContent = waveLabel();
    if (survival) {
      // bar = kemajuan menuju gelombang besar berikutnya (kelipatan 5); tepat di kelipatan 5 bar penuh lalu mulai lagi
      const inCycle = s.wavesStarted === 0 ? 0 : ((s.wavesStarted - 1) % SURVIVAL.bigEvery) + 1;
      waveBar.style.setProperty('--v', `${(inCycle / SURVIVAL.bigEvery) * 100}%`);
      waveMeter.setAttribute('aria-valuenow', String(inCycle));
    } else {
      waveBar.style.setProperty('--v', `${(s.wavesCompleted / s.totalWaves) * 100}%`);
      waveMeter.setAttribute('aria-valuenow', String(s.wavesStarted));
    }
    const g = s.guardsReady;
    guardText.textContent = `${g} / 5`;
    guardBar.style.setProperty('--v', `${(g / 5) * 100}%`);
    guardMeter.setAttribute('aria-valuenow', String(g));
    guardMeter.classList.toggle('meter--warn', g < 5);
    const resume = session.state.paused && !dialog;
    pauseLbl.textContent = resume ? 'Lanjut' : 'Jeda';
    pauseBtn.firstElementChild?.replaceWith(icon(resume ? 'play' : 'pause'));
    pauseBtn.setAttribute('aria-label', session.state.paused && !dialog ? 'Lanjutkan permainan' : 'Jeda permainan');
  }
  function syncThreat(): void {
    const t = sim().laneThreats();
    const key = t.join('');
    if (key === lastThreat) return;
    lastThreat = key;
    pips.forEach((p, i) => { p.className = t[i] === 2 ? 'on' : t[i] === 1 ? 'warn' : ''; });
    const n2 = t.filter((v) => v === 2).length, n1 = t.filter((v) => v === 1).length;
    threat.setAttribute('aria-label', n2 ? `Ancaman: ${n2} lajur dekat rumah` : n1 ? `Ancaman: zombie di ${n1} lajur` : 'Ancaman per lajur: aman');
  }

  // ===== Banner & field =====
  const banner = h('div', { class: 'banner', role: 'status', 'aria-live': 'polite', hidden: true });
  function showBanner(text: string, kind: 'info' | 'warn' | 'danger' | 'ok' | 'big' = 'info', ms = 2200): void {
    if (kind === 'big') banner.replaceChildren(h('i', { class: 'banner__flag', 'aria-hidden': 'true' }), h('span', {}, text), h('i', { class: 'banner__flag banner__flag--r', 'aria-hidden': 'true' }));
    else {
      const ic: IconName | null = kind === 'ok' ? 'check' : kind === 'danger' ? 'zombie' : kind === 'warn' ? 'flag' : null;
      banner.replaceChildren(...(ic ? [icon(ic)] : []), h('span', {}, text));
    }
    banner.className = `banner banner--${kind}`; banner.hidden = false;
    window.clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(() => { banner.hidden = true; }, ms);
  }
  const loading = h('div', { class: 'loading', role: 'status' }, h('div', { class: 'spinner' }), h('p', {}, 'Memuat kebun…'));
  const field = h('div', { class: 'play__field' }, h('span', { class: 'play__chip' }, survival ? MAP.name : `${MAP.name} · ${stage.name}`), loading, banner, toast.el);

  // ===== Tray =====
  const detail = h('div', { class: 'tray__detail', 'aria-live': 'polite' });
  const showDetail = (c: PlantCard | null) => {
    const sel = session.state.selectedPlant;
    const d = (c ?? cards.find((x) => x.def.id === sel))?.def;
    if (!d) { detail.textContent = session.state.tool === 'remove' ? 'Ketuk tanaman untuk mencabutnya (+50% Sun).' : ''; return; }
    const cost = sim().costOf(d.id as PlantId);
    detail.replaceChildren(h('b', {}, d.name), `${d.category} · ${d.role} · ${cost} Sun${cost !== d.provisionalCost ? ` (harga dasar ${d.provisionalCost})` : ''} · cooldown ${d.provisionalCooldown} dtk. ${d.description}`);
  };
  const cards = PLANTS.filter((p) => MAP.loadout.includes(p.id)).map((p, i) => new PlantCard(p, i, (c) => {
    if (!session.running) return;
    if (c.state === 'cooldown') { toast.show(`${c.def.name} sedang cooldown`); showDetail(c); return; }
    if (c.state === 'disabled') { toast.show(`Sun tidak cukup untuk ${c.def.name} (${c.currentCost})`); flashShort(); showDetail(c); return; }
    session.select(session.state.selectedPlant === c.def.id ? null : (c.def.id as PlantId));
  }));
  const lastFrac = new Map<PlantCard, number>();
  let lastSun = -1;
  cards.forEach((c) => {
    c.setCost(sim().costOf(c.def.id as PlantId));
    c.setSun(sim().sun);
    c.el.addEventListener('mouseenter', () => showDetail(c));
    c.el.addEventListener('focus', () => showDetail(c));
    c.el.addEventListener('mouseleave', () => showDetail(null));
  });
  const tray = h('div', { class: 'tray', role: 'toolbar', 'aria-label': 'Kartu tanaman', 'aria-orientation': 'horizontal' }, ...cards.map((c) => c.el));
  tray.addEventListener('keydown', (e) => {
    const i = cards.findIndex((c) => c.el === document.activeElement);
    if (i < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault();
    cards[(i + (e.key === 'ArrowRight' ? 1 : cards.length - 1)) % cards.length]!.el.focus();
  });
  const collectBtn = button('', () => collectAll(), 'btn--tool btn--sun', { 'aria-label': 'Ambil Sun (S)', 'aria-keyshortcuts': 'S', title: 'Ambil semua Sun (S)' });
  collectBtn.append(icon('sun'), h('span', { class: 'btn__txt' }, 'Ambil Sun'));
  const removeBtn = button('', () => toggleRemove(), 'shovel', { 'aria-label': 'Cabut (X)', 'aria-pressed': 'false', 'aria-keyshortcuts': 'X', title: 'Cabut tanaman (X)' });
  removeBtn.append(icon('shovel'), h('span', { class: 'shovel__txt' }, 'Cabut'));
  const bookBtn = button('', () => {
    const wasPaused = session.state.paused;
    session.setPaused(true);
    track(openEncyclopedia(ctx.shell.progress.get(), () => { dialog = null; if (!wasPaused) session.setPaused(false); syncHud(); }));
  }, 'btn--tool btn--book', { 'aria-label': 'Ensiklopedia', title: 'Ensiklopedia' });
  bookBtn.append(icon('book'));
  const muteBtn = button('', () => { store.set('muted', !store.get().muted); syncMute(); }, 'btn--tool btn--mute', { 'aria-label': 'Bisukan suara', 'aria-pressed': String(store.get().muted), title: 'Bisukan / nyalakan suara' });
  muteBtn.append(icon('sound'), icon('mute'));
  const offMute = store.subscribe(() => syncMute());
  function syncMute(): void {
    const m = store.get().muted;
    muteBtn.setAttribute('aria-pressed', String(m));
    muteBtn.setAttribute('aria-label', m ? 'Nyalakan suara' : 'Bisukan suara');
  }
  const topRight = h('div', { class: 'topright' }, collectBtn, bookBtn, muteBtn, pauseBtn);

  function flashShort(): void {
    sunBox.classList.add('is-short');
    window.clearTimeout(shortTimer);
    shortTimer = window.setTimeout(() => sunBox.classList.remove('is-short'), 600);
  }
  function collectAll(): void {
    if (!session.running) return;
    if (sim().collectAllSun() === 0) toast.show('Tidak ada Sun untuk diambil');
  }
  function toggleRemove(): void {
    if (!session.running) return;
    session.setTool(session.state.tool === 'remove' ? 'plant' : 'remove');
  }

  // ===== Sinkronisasi status UI =====
  session.on('change', (s) => {
    cards.forEach((c) => c.setSelected(c.def.id === s.selectedPlant));
    removeBtn.setAttribute('aria-pressed', String(s.tool === 'remove'));
    showDetail(null);
    syncHud();
  });
  session.on('notice', (m) => toast.show(m));
  session.on('frame', () => {
    const s = sim();
    if (s.sun !== lastSun) { lastSun = s.sun; cards.forEach((c) => c.setSun(s.sun)); }
    for (const c of cards) {
      const id = c.def.id as PlantId;
      const f = s.cooldownLeft(id) / plantCooldown(id);
      if (lastFrac.get(c) !== f) { lastFrac.set(c, f); c.setCooldown(f); }
    }
    syncThreat();
  });
  session.on('sim', onSim);
  session.on('restart', () => { lastSun = -1; lastFrac.clear(); lastThreat = ''; syncHud(); syncThreat(); });

  function onSim(e: GameEvent): void {
    const id = sfxForEvent(e);
    if (id && sfx.play(id)) { const d = STINGER_MS[id]; if (d) music.duckFor(d); }
    switch (e.type) {
      case 'resource-changed': case 'wave-completed': syncHud(); break;
      case 'zombie-defeated': if (survival) syncHud(); break;
      case 'wave-started':
        showBanner(survival ? (e.big ? `Gelombang besar! Gelombang ${e.wave}` : `Gelombang ${e.wave}`) : e.big ? `Gelombang besar! ${e.wave} dari ${e.total}` : `Gelombang ${e.wave} dari ${e.total}`, e.big ? 'big' : 'info', e.big ? 2800 : 2200);
        if (e.big) session.emit('shake', undefined); // getar ringan; scene menghormati reduced motion & pengaturan getar
        syncHud(); break;
      case 'wave-warning': showBanner('Gelombang besar mendekat!', 'warn', 2800); break;
      case 'placement-rejected': if (e.reason === 'insufficient-sun') flashShort(); break;
      case 'guard-triggered': showBanner(`Gerobak pengaman lajur ${e.row + 1} aktif!`, 'danger'); syncHud(); break;
      case 'stage-won': music.stop(); endTimer = window.setTimeout(() => result('victory'), 1000); showBanner('Semua gelombang tertahan!', 'ok', 3000); break;
      case 'stage-lost': music.stop(); endTimer = window.setTimeout(() => result('defeat'), 1000); showBanner('Rumah tertembus!', 'danger', 3000); break;
      default: break;
    }
    if (e.type === 'wave-completed' && !survival && e.wave < e.total) showBanner(`Gelombang ${e.wave} selesai`, 'ok');
  }

  // ===== Dialog =====
  function track(d: DialogHandle): DialogHandle { dialog = d; return d; }

  function survivalResult(): void {
    const s = sim();
    const waves = s.wavesCompleted, kills = s.stats.zombiesDefeated;
    const prev = ctx.shell.progress.get().survival?.[level.stageId];
    const isRecord = commitScore();
    const best = ctx.shell.progress.get().survival?.[level.stageId];
    const dl = h('dl', { class: 'stat-grid' });
    for (const [k, v] of [['Gelombang dilewati', String(waves)], ['Zombie dikalahkan', String(kills)], ['Rekor lingkungan ini', best ? `Gelombang ${best.waves} · ${best.kills} zombie` : '—'], ['Gelombang dicapai', String(s.wavesStarted)], ['Sun terkumpul', String(s.stats.sunCollected)], ['Waktu', fmtTime(s.time)]] as const) dl.append(h('dt', {}, k), h('dd', {}, v));
    const lines = NPC_LINES.lose;
    track(openDialog({
      title: 'Rumah Tertembus', variant: 'defeat', icon: 'zombie', onClose: () => { dialog = null; syncHud(); },
      body: h('div', { class: 'result result--survival', 'data-result': 'survival' },
        resultCast(false),
        h('p', { class: 'result__score', role: 'status' }, h('b', {}, `Gelombang ${waves}`), ` · ${kills} zombie`),
        h('p', { class: 'result__record' }, isRecord ? (prev ? 'Rekor baru!' : 'Rekor pertama!') : best ? `Rekor terbaik: gelombang ${best.waves} · ${best.kills} zombie` : ''),
        h('p', { class: 'result__quote' }, `“${lines.wakwe}” — Wak We`),
        dl,
        h('p', { class: 'settings__note result__note' }, `Survival di ${stage.name} · seed ${session.currentSeed}`)),
      actions: [
        { label: 'Menu', kind: 'ghost', icon: 'home', onClick: () => ctx.go('title') },
        { label: 'Ulangi', kind: 'primary', icon: 'retry', autofocus: true, onClick: () => restartGame() }
      ]
    }));
  }

  /** Hujan bintang & koin untuk kemenangan (dekoratif; 14 elemen; tidak dibuat saat reduced motion). */
  function confetti(): HTMLElement | null {
    if (store.get().reducedMotion) return null;
    const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
    for (let i = 0; i < 14; i++) {
      const c = icon(i % 3 === 0 ? 'coin' : 'star');
      c.style.cssText = `--x:${(i * 71) % 96}%;--s:${16 + (i * 7) % 14}px;--d:${3.2 + (i % 5) * 0.5}s;--w:${(i % 7) * 0.35}s;--r:${(i % 2 ? 1 : -1) * (240 + i * 20)}deg`;
      box.append(c);
    }
    return box;
  }

  function result(kind: 'victory' | 'defeat'): void {
    if (destroyed) return;
    if (survival) { survivalResult(); return; }
    const s = sim();
    const dl = h('dl', { class: 'stat-grid' });
    for (const [k, v] of [['Zombie dikalahkan', String(s.stats.zombiesDefeated)], ['Sun terkumpul', String(s.stats.sunCollected)], ['Tanaman hilang', String(s.stats.plantsLost)], ['Gerobak pengaman terpakai', `${5 - s.guardsReady} dari 5`], ['Waktu', fmtTime(s.time)]] as const) dl.append(h('dt', {}, k), h('dd', {}, v));
    const win = kind === 'victory';
    const cdef = level.mode === 'challenge' ? CHALLENGE_BY_ID.get(level.challengeId ?? '') : undefined;
    let rec: { stars: number; improved: boolean } | null = null;
    let next: LevelDef | null = null;
    if (cdef) {
      if (win) {
        const stars = starsForChallenge(cdef, true, 5 - s.guardsReady, s.stats.plantsLost, s.time) as 1 | 2 | 3;
        rec = { stars, improved: ctx.shell.progress.challengeWin(cdef.id, stars, s.time) };
      }
      const nd = CHALLENGES[CHALLENGES.findIndex((c) => c.id === cdef.id) + 1];
      next = win && nd ? challengeLevel(nd) : null;
    } else {
      rec = win ? ctx.shell.progress.win(level.id, 5 - s.guardsReady, s.stats.plantsLost, s.time) : null;
      next = LEVELS[LEVELS.findIndex((l) => l.id === level.id) + 1] ?? null;
    }
    const lines = win ? NPC_LINES.win : NPC_LINES.lose;
    track(openDialog({
      title: win ? 'Kebun Aman!' : 'Rumah Tertembus', variant: kind, icon: win ? 'trophy' : 'zombie', onClose: () => { dialog = null; syncHud(); },
      body: h('div', { class: 'result', 'data-result': kind },
        win ? confetti() : null,
        resultCast(win),
        h('p', { class: 'result__quote' }, `“${lines.wakwe}” — Wak We`),
        ...(rec ? [h('p', { class: 'result__stars', role: 'img', 'aria-label': `${rec.stars} dari 3 bintang` }, starRow(rec.stars)), ...(rec.improved ? [h('p', { class: 'result__record', role: 'status' }, 'Rekor baru!')] : [])] : []),
        dl,
        h('p', { class: 'settings__note result__note' }, win ? `Semua ${s.totalWaves} gelombang berhasil ditahan di ${stage.name}.` : 'Zombie lolos ke rumah saat gerobak pengaman lajur itu sudah habis. Perkuat lajur yang jebol dan coba lagi.', ` ${cdef ? `Tantangan ${level.number}` : `Level ${level.id}`} · seed ${session.currentSeed}`),
        ...(cdef ? [h('p', { class: 'settings__note result__note' }, `Bintang 2: ${ruleText(cdef.two)}. Bintang 3: ${ruleText(cdef.three)}.`)] : [])),
      actions: [
        { label: 'Menu', kind: 'ghost', icon: 'home', onClick: () => ctx.go(cdef ? 'challenge' : 'title') },
        { label: 'Ulangi', kind: win && next ? 'ghost' : 'primary', icon: 'retry', autofocus: !(win && next), onClick: () => restartGame() },
        ...(win && next ? [{ label: cdef ? 'Tantangan berikutnya' : 'Level berikutnya', kind: 'primary' as const, icon: 'next' as const, autofocus: true, onClick: () => ctx.pick(next) }] : [])
      ]
    }));
  }

  function pause(): void {
    if (dialog || sim().status !== 'running') return;
    session.setPaused(true);
    const s = sim();
    const dl = h('dl', { class: 'stat-grid' });
    const rows: [string, string][] = [['Gelombang', survival ? String(s.wavesStarted) : `${s.wavesStarted} / ${s.totalWaves}`]];
    if (survival) rows.push(['Zombie dikalahkan', String(s.stats.zombiesDefeated)]);
    rows.push(['Sun', String(s.sun)], ['Waktu', fmtTime(s.time)]);
    for (const [k, v] of rows) dl.append(h('dt', {}, k), h('dd', {}, v));
    const rePause = () => session.setPaused(true);
    track(openDialog({
      title: 'Jeda', icon: 'pause', body: h('div', { class: 'pmenu' }, dl, h('p', { class: 'settings__note' }, `Seed ${session.currentSeed} (untuk laporan bug)`)),
      onClose: () => { dialog = null; session.setPaused(false); syncHud(); },
      actions: [
        { label: 'Keluar ke menu', kind: 'danger', icon: 'home', onClick: () => { rePause(); confirmDialog({ title: 'Keluar ke menu?', message: survival ? 'Skor ronde ini tetap dicatat bila melampaui rekor.' : 'Kemajuan ronde ini akan hilang.', confirmLabel: 'Keluar', danger: true, onConfirm: () => { commitScore(); ctx.go('title'); }, onCancel: () => pause() }); } },
        { label: 'Ulangi', icon: 'retry', onClick: () => { rePause(); confirmDialog({ title: 'Ulangi ronde?', message: 'Semua tanaman, zombie, dan Sun akan direset.', confirmLabel: 'Ulangi', onConfirm: () => restartGame(), onCancel: () => pause() }); } },
        { label: 'Bantuan', icon: 'help', onClick: () => { rePause(); showTutorial(() => pause()); } },
        { label: 'Pengaturan', icon: 'gear', onClick: () => { rePause(); window.setTimeout(() => ctx.shell.settings.open(), 0); syncHud(); } },
        { label: 'Lanjut', kind: 'primary', icon: 'play', autofocus: true }
      ]
    }));
  }
  function restartGame(): void {
    commitScore();
    window.clearTimeout(endTimer); window.clearTimeout(bannerTimer);
    banner.hidden = true; toast.el.hidden = true;
    session.restart();
    music.stop(); music.play(trackId);
    cards.forEach((c) => { c.setSelected(false); c.setCooldown(0); });
    showDetail(null);
  }

  // ===== Keyboard & visibilitas =====
  const onKey = (e: KeyboardEvent) => {
    if (document.getElementById('app')?.hasAttribute('inert')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    if (/^[1-9]$/.test(e.key)) cards[Number(e.key) - 1]?.el.click();
    else if (e.key === 's' || e.key === 'S') collectAll();
    else if (e.key === 'x' || e.key === 'X') toggleRemove();
    else if (e.key === 'Escape') { if (session.state.selectedPlant || session.state.tool === 'remove') session.clearSelection(); else pause(); }
    else if (e.key === 'p' || e.key === 'P') pause();
  };
  document.addEventListener('keydown', onKey);
  const onVisibility = () => { if (document.hidden && session.running && !dialog) pause(); };
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('visibilitychange', onVis);

  async function start(): Promise<void> {
    try {
      const { createGame } = await import('../../game/createGame');
      if (destroyed) return;
      session.on('ready', () => {
        const qa = qaName(location.search);
        if (qa === 'sprites') Object.assign(window, { __lveSprites: auditSprites() });
        if (qa) applyQaScenario(session, qa); loading.classList.add('is-leaving'); window.setTimeout(() => loading.remove(), 520); syncHud(); });
      game = createGame(field, session);
      field.append(banner, toast.el);
    } catch (e) {
      console.error('[LvE] gagal memulai permainan', e);
      loading.replaceChildren(h('p', { role: 'alert' }, 'Gagal memuat permainan.'), button('Coba lagi', () => location.reload(), 'btn--primary'), button('Menu', () => ctx.go('title')));
    }
  }

  const sunBox2 = sunBox;
  const seedbar = h('div', { class: 'seedbar' }, sunBox2, tray);
  const bar = h('div', { class: 'hudtop' }, seedbar, removeBtn);
  const el = h('section', { class: 'play', 'aria-label': `Permainan ${stage.name}` }, field, bar, topRight, progress, detail);
  // Tinggi bar kartu mengikuti rumus layout yang sama dengan papan (px), diukur dari area bermain sebenarnya.
  const syncHudVars = () => { const hgt = field.clientHeight || el.clientHeight; if (hgt > 0) el.style.setProperty('--hud-h', `${hudTopFor(hgt)}px`); };
  const roHud = typeof ResizeObserver === 'function' ? new ResizeObserver(syncHudVars) : null;
  roHud?.observe(el);
  syncHudVars();
  const offOrient = guardOrientation(el, session);
  el.addEventListener('pointerdown', unlockAudio, true); el.addEventListener('touchend', unlockAudio, { capture: true, passive: true });
  document.addEventListener('keydown', unlockAudio, true);
  // warna lingkungan untuk layar muat (transisi bersih tanpa kedip)
  el.style.setProperty('--env-sky', stage.env.palette.skyBottom); el.style.setProperty('--env-grass', stage.env.palette.grass);

  return {
    el,
    focus: () => {
      void start();
      if (!tutorialSeen) { tutorialSeen = true; session.setPaused(true); showTutorial(() => session.setPaused(false)); }
    },
    destroy: () => {
      commitScore();
      destroyed = true;
      offOrient(); roHud?.disconnect();
      window.clearTimeout(endTimer); window.clearTimeout(bannerTimer); window.clearTimeout(shortTimer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('visibilitychange', onVis);
      el.removeEventListener('pointerdown', unlockAudio, true); document.removeEventListener('keydown', unlockAudio, true);
      offAudio(); offMute(); offDuck(); sfx.dispose(); music.dispose();
      offStore(); cards.forEach((c) => c.destroy()); toast.destroy();
      session.dispose();
      game?.destroy(true);
    }
  };
}
