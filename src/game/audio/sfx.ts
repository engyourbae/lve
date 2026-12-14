import type { GameEvent } from '../sim/types';

/**
 * Efek suara prosedural kecil (Web Audio). Tanpa berkas audio → tanpa lisensi pihak ketiga.
 * Aturan: AudioContext TIDAK dibuat sebelum interaksi pertama pengguna (`unlock()` dipanggil dari gestur);
 * volume = utama × efek; tombol bisu mematikan semuanya.
 */
export const SFX_IDS = ['plant_place', 'sun_collect', 'plant_attack', 'projectile_hit', 'zombie_defeat', 'wave_warning', 'guard_launch', 'stage_win', 'stage_lose'] as const;
/** Kunci efek suara = kunci di public/audio/manifest.json (satu daftar; dijaga tes audio-manifest). */
export type SfxId = typeof SFX_IDS[number];

export interface Tone {
  type: OscillatorType | 'noise';
  /** Frekuensi awal → akhir (Hz); diabaikan untuk noise (f0 = pusat filter). */
  f0: number; f1: number;
  /** Mulai (dtk dari saat diputar), durasi (dtk), puncak volume 0..1. */
  at: number; dur: number; vol: number;
}

export const SFX_DEFS: Readonly<Record<SfxId, readonly Tone[]>> = {
  plant_place: [{ type: 'sine', f0: 220, f1: 140, at: 0, dur: 0.12, vol: 0.5 }, { type: 'noise', f0: 500, f1: 500, at: 0, dur: 0.08, vol: 0.25 }],
  sun_collect: [{ type: 'sine', f0: 660, f1: 880, at: 0, dur: 0.1, vol: 0.4 }, { type: 'sine', f0: 990, f1: 1320, at: 0.07, dur: 0.14, vol: 0.35 }],
  plant_attack: [{ type: 'triangle', f0: 520, f1: 260, at: 0, dur: 0.09, vol: 0.3 }],
  projectile_hit: [{ type: 'noise', f0: 900, f1: 900, at: 0, dur: 0.06, vol: 0.35 }, { type: 'square', f0: 180, f1: 120, at: 0, dur: 0.05, vol: 0.2 }],
  zombie_defeat: [{ type: 'sawtooth', f0: 240, f1: 70, at: 0, dur: 0.35, vol: 0.3 }, { type: 'noise', f0: 300, f1: 300, at: 0.05, dur: 0.18, vol: 0.2 }],
  wave_warning: [{ type: 'sawtooth', f0: 110, f1: 110, at: 0, dur: 0.5, vol: 0.35 }, { type: 'sawtooth', f0: 165, f1: 165, at: 0.35, dur: 0.5, vol: 0.35 }, { type: 'sawtooth', f0: 220, f1: 196, at: 0.7, dur: 0.8, vol: 0.4 }],
  guard_launch: [{ type: 'noise', f0: 700, f1: 700, at: 0, dur: 0.5, vol: 0.3 }, { type: 'square', f0: 140, f1: 90, at: 0, dur: 0.4, vol: 0.2 }],
  stage_win: [{ type: 'triangle', f0: 523, f1: 523, at: 0, dur: 0.18, vol: 0.4 }, { type: 'triangle', f0: 659, f1: 659, at: 0.16, dur: 0.18, vol: 0.4 }, { type: 'triangle', f0: 784, f1: 784, at: 0.32, dur: 0.18, vol: 0.4 }, { type: 'triangle', f0: 1047, f1: 1047, at: 0.5, dur: 0.5, vol: 0.45 }],
  stage_lose: [{ type: 'triangle', f0: 392, f1: 392, at: 0, dur: 0.25, vol: 0.4 }, { type: 'triangle', f0: 330, f1: 330, at: 0.22, dur: 0.25, vol: 0.4 }, { type: 'triangle', f0: 262, f1: 196, at: 0.44, dur: 0.7, vol: 0.45 }]
};

/**
 * R6 — penyetelan kenyaringan (dB) per efek, diukur dengan Web Audio nyata (`tools/audio-mix-r6.mjs`, OfflineAudioContext, master 80 · efek 80).
 * Sasaran: RMS selama bunyi ≈ −33 dBFS untuk efek sesekali, ≈ −34…−36 dBFS untuk efek yang sering berulang (tembakan, kena, zombie kalah).
 * Sebelum penyetelan selisih terkeras–terpelan 7,9 dB (tembakan −38,7 · kena −40,2 vs menang −32,9); sesudahnya ≤ 3 dB. Nilai tercatat di docs/AUDIO-MIX.md.
 */
export const SFX_TRIM_DB: Readonly<Record<SfxId, number>> = {
  plant_place: -0.7, sun_collect: -1, plant_attack: 3.7, projectile_hit: 4.2, zombie_defeat: 4.4, wave_warning: 1.8, guard_launch: 3.4, stage_win: 0, stage_lose: 0
};
/** Efek yang meredam musik sebentar (ms) agar jelas terdengar: peringatan gelombang besar dan fanfare akhir. */
export const STINGER_MS: Readonly<Partial<Record<SfxId, number>>> = { wave_warning: 1700, stage_win: 1300, stage_lose: 1300 };
export const sfxTrim = (id: SfxId): number => Math.pow(10, SFX_TRIM_DB[id] / 20);

/** Jeda minimum antar pemutaran id yang sama (ms) agar tidak berisik saat banyak tembakan. */
export const SFX_MIN_GAP_MS: Readonly<Record<SfxId, number>> = { plant_place: 60, sun_collect: 40, plant_attack: 90, projectile_hit: 60, zombie_defeat: 80, wave_warning: 1500, guard_launch: 500, stage_win: 2000, stage_lose: 2000 };
export const MAX_VOICES = 10;

export function sfxForEvent(e: GameEvent): SfxId | null {
  switch (e.type) {
    case 'plant-placed': return e.cost > 0 ? 'plant_place' : null;
    case 'sun-collected': return 'sun_collect';
    case 'projectile-fired': return 'plant_attack';
    case 'projectile-hit': return 'projectile_hit';
    case 'zombie-defeated': return 'zombie_defeat';
    case 'wave-started': return e.big ? 'wave_warning' : null;
    case 'guard-triggered': return 'guard_launch';
    case 'stage-won': return 'stage_win';
    case 'stage-lost': return 'stage_lose';
    default: return null;
  }
}

/** Penguat akhir 0..1 dari pengaturan (utama × efek, 0..100) dan bisu. */
export function sfxGain(master: number, sfx: number, muted: boolean): number {
  if (muted) return 0;
  const c = (v: number) => Math.min(100, Math.max(0, Number.isFinite(v) ? v : 0)) / 100;
  return c(master) * c(sfx) * 0.6;
}

/** Kurva tanh untuk pembatas lembut; murni dan deterministik (diuji). */
export function softClipCurve(n = 1025): Float32Array<ArrayBuffer> {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1)) * 2 - 1);
  return c;
}

type Ctor = new () => AudioContext;
const defaultCtor = (): Ctor | undefined => {
  const g = globalThis as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return g.AudioContext ?? g.webkitAudioContext;
};

export class SfxEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private gain = 0;
  private last = new Map<SfxId, number>();
  private voices = 0;
  private disposed = false;

  constructor(private ctor: Ctor | undefined = defaultCtor(), private clock: () => number = () => Date.now()) {}

  /** Sudah dibuka oleh gestur pengguna? Sebelum itu tidak ada AudioContext sama sekali. */
  get unlocked(): boolean { return this.ctx !== null; }
  get supported(): boolean { return this.ctor !== undefined; }
  get activeVoices(): number { return this.voices; }

  /** Panggil dari pendengar gestur (pointerdown/keydown/touchend). Aman dipanggil berulang. */
  unlock(): boolean {
    if (this.disposed || !this.ctor) return false;
    if (!this.ctx) {
      try {
        this.ctx = new this.ctor();
        this.master = this.ctx.createGain(); this.master.gain.value = this.gain;
        // Pembatas lembut tanh: hampir linear di level normal (puncak ≈ −13 dBFS), tidak pernah klip saat banyak suara serentak / volume 100.
        // (DynamicsCompressor sengaja tidak dipakai: dukungan makeup-gain-nya mengubah kenyaringan efek pendek secara tak terduga — terukur di R6.)
        const ws = typeof this.ctx.createWaveShaper === 'function' ? this.ctx.createWaveShaper() : null;
        if (ws) { ws.curve = softClipCurve(); this.master.connect(ws); ws.connect(this.ctx.destination); }
        else this.master.connect(this.ctx.destination);
      } catch { this.ctx = null; return false; }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
    return true;
  }

  setLevels(master: number, sfx: number, muted: boolean): void {
    this.gain = sfxGain(master, sfx, muted);
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.gain, this.ctx.currentTime, 0.01);
  }

  /** Tangguhkan saat tab tersembunyi / lanjutkan saat kembali. */
  setHidden(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend().catch(() => undefined); else void this.ctx.resume().catch(() => undefined);
  }

  play(id: SfxId): boolean {
    if (this.disposed || !this.ctx || !this.master || this.gain <= 0) return false; // sebelum gestur / bisu → diam
    const now = this.clock();
    if (now - (this.last.get(id) ?? -1e9) < SFX_MIN_GAP_MS[id]) return false;
    if (this.voices >= MAX_VOICES) return false;
    this.last.set(id, now);
    const ctx = this.ctx, t0 = ctx.currentTime, trim = sfxTrim(id);
    for (const tn of SFX_DEFS[id]) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + tn.at);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, tn.vol * trim), t0 + tn.at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + tn.at + tn.dur);
      let src: AudioScheduledSourceNode;
      if (tn.type === 'noise') {
        const buf = (this.noise ??= this.makeNoise(ctx));
        const s = ctx.createBufferSource(); s.buffer = buf;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = tn.f0; f.Q.value = 0.8;
        s.connect(f); f.connect(g); src = s;
      } else {
        const o = ctx.createOscillator(); o.type = tn.type;
        o.frequency.setValueAtTime(tn.f0, t0 + tn.at);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, tn.f1), t0 + tn.at + tn.dur);
        o.connect(g); src = o;
      }
      g.connect(this.master);
      this.voices++;
      src.onended = () => { this.voices = Math.max(0, this.voices - 1); g.disconnect(); };
      src.start(t0 + tn.at); src.stop(t0 + tn.at + tn.dur + 0.02);
    }
    return true;
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
    const d = buf.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < d.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; d[i] = ((seed >>> 8) / 8388608) - 1; }
    return buf;
  }

  dispose(): void {
    this.disposed = true;
    const c = this.ctx; this.ctx = null; this.master = null;
    if (c) void c.close().catch(() => undefined);
  }
}
