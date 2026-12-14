import ts from 'typescript';
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

/**
 * R6 — ukur campuran suara dengan Web Audio NYATA (OfflineAudioContext di Chromium) memakai mesin SfxEngine/MusicEngine
 * dari kode sumber apa adanya (ditranspilasi, bukan salinan). Semua angka dBFS pada master 80 · efek 80 · musik 70 (bawaan).
 */
export interface Level { peak: number; win: number; avg: number; span: number }
export interface MixReport {
  sfx: Record<string, Level>; music: Record<string, Level>;
  /** Semua efek diputar bersamaan pada master 100 · efek 100: puncak dBFS (harus < 0). */
  stress: { peak: number; voices: number };
  /** Bus musik (gain akhir) relatif terhadap penuh: normal, dijeda (dialog), saat fanfare. */
  duck: { normal: number; paused: number; stinger: number; both: number };
}

const tr = (p: string): string => ts.transpileModule(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;

export async function measureMix(page: Page): Promise<MixReport> {
  await page.goto('about:blank');
  return page.evaluate(async ({ sfxJs, musicJs }) => {
    const imp = (js: string): Promise<any> => import(/* @vite-ignore */ URL.createObjectURL(new Blob([js], { type: 'text/javascript' })));
    const sfx = await imp(sfxJs), music = await imp(musicJs);
    const SR = 44100, db = (x: number): number => (x > 0 ? 20 * Math.log10(x) : -120);
    const stats = (buf: AudioBuffer, spanSec?: number): Level => {
      const d = buf.getChannelData(0), win = Math.floor(SR * 0.4); let peak = 0, best = 0, tot = 0;
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]!); if (a > peak) peak = a; tot += d[i]! * d[i]!; }
      for (let s = 0; s + win <= d.length; s += Math.floor(win / 4)) { let e = 0; for (let i = s; i < s + win; i++) e += d[i]! * d[i]!; best = Math.max(best, e / win); }
      let span = -120;
      if (spanSec) { const n = Math.floor(SR * spanSec); let e = 0; for (let i = 0; i < n; i++) e += d[i]! * d[i]!; span = db(Math.sqrt(e / n)); }
      return { peak: db(peak), win: db(Math.sqrt(best)), avg: db(Math.sqrt(tot / d.length)), span };
    };
    const out: MixReport = { sfx: {}, music: {}, stress: { peak: 0, voices: 0 }, duck: { normal: 0, paused: 0, stinger: 0, both: 0 } };
    for (const id of sfx.SFX_IDS as string[]) {
      let ctx!: OfflineAudioContext; class C extends OfflineAudioContext { constructor() { super(1, SR * 3, SR); ctx = this; } }
      const e = new sfx.SfxEngine(C, () => 0); e.unlock(); e.setLevels(80, 80, false); e.play(id);
      const span = Math.max(...sfx.SFX_DEFS[id].map((t: { at: number; dur: number }) => t.at + t.dur));
      out.sfx[id] = stats(await ctx.startRendering(), span);
    }
    { // semua efek serentak pada volume penuh → pembatas lembut tidak boleh membiarkan klip
      let ctx!: OfflineAudioContext; class C extends OfflineAudioContext { constructor() { super(1, SR * 3, SR); ctx = this; } }
      const t = { now: 0 }; const e = new sfx.SfxEngine(C, () => t.now); e.unlock(); e.setLevels(100, 100, false);
      for (let k = 0; k < 3; k++) for (const id of sfx.SFX_IDS as string[]) { t.now += 5000; e.play(id); }
      const voices = e.activeVoices; // sebelum render selesai (setelah itu semua suara berakhir)
      out.stress = { peak: stats(await ctx.startRendering()).peak, voices };
    }
    for (const id of music.MUSIC_IDS as string[]) {
      const secs = 10; let ctx!: OfflineAudioContext; class C extends OfflineAudioContext { constructor() { super(1, SR * secs, SR); ctx = this; } }
      const e = new music.MusicEngine(C, { set: () => 0, clear: () => undefined }); e.play(id); e.unlock(); e.setLevels(80, 70, false);
      for (let t = 0.25; t < secs - 0.5; t += 0.25) void ctx.suspend(t).then(() => { e.pump(); void ctx.resume(); });
      const buf = await ctx.startRendering();
      const d = buf.getChannelData(0).slice(SR * 2); const b2 = new AudioBuffer({ length: d.length, sampleRate: SR, numberOfChannels: 1 }); b2.copyToChannel(d, 0);
      out.music[id] = stats(b2);
    }
    { // peredaman bus musik: dibaca dari gain bus pada konteks palsu ringan
      const gains: { gain: { value: number } }[] = [];
      class F { state = 'running'; currentTime = 0; destination = {};
        createGain() { const g = { gain: { value: 0, setValueAtTime() { return this; }, linearRampToValueAtTime() { return this; }, exponentialRampToValueAtTime() { return this; }, setTargetAtTime(v: number) { this.value = v; return this; } }, connect() { return this; }, disconnect() { } }; gains.push(g as never); return g; }
        createOscillator() { return { type: '', frequency: { setValueAtTime() { return this; } }, connect() { return this; }, start() { }, stop() { } }; }
        close() { return Promise.resolve(); }
        resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } }
      const e = new music.MusicEngine(F, { set: () => 0, clear: () => undefined }); e.unlock(); e.setLevels(100, 100, false);
      const bus = gains[0]!, full = bus.gain.value;
      e.setPaused(true); const paused = bus.gain.value / full; e.setPaused(false);
      e.duckFor(60); const stinger = bus.gain.value / full; e.setPaused(true); const both = bus.gain.value / full;
      e.setPaused(false); await new Promise((r) => setTimeout(r, 120));
      out.duck = { normal: bus.gain.value / full, paused, stinger, both }; e.dispose();
    }
    return out;
  }, { sfxJs: tr('src/game/audio/sfx.ts'), musicJs: tr('src/game/audio/music.ts') });
}

export function formatMix(r: MixReport): string {
  const f = (x: number): string => x.toFixed(1).padStart(7);
  const rows = ['| Efek | Puncak | RMS bunyi | RMS 400 ms |', '|---|---:|---:|---:|'];
  for (const [k, v] of Object.entries(r.sfx)) rows.push(`| ${k} | ${f(v.peak)} | ${f(v.span)} | ${f(v.win)} |`);
  rows.push('', '| Musik | Puncak | RMS 400 ms terkeras | RMS rata-rata |', '|---|---:|---:|---:|');
  for (const [k, v] of Object.entries(r.music)) rows.push(`| ${k} | ${f(v.peak)} | ${f(v.win)} | ${f(v.avg)} |`);
  return rows.join('\n');
}
