/**
 * Musik latar prosedural (Web Audio, tanpa berkas pihak ketiga): satu loop tenang per lingkungan + satu loop tegang untuk arena bos.
 * Pola dibangkitkan deterministik dari biji (motif A/B), sehingga loop selalu sama dan bisa diuji.
 * Aturan sama dengan SFX: AudioContext baru dibuat setelah gestur pengguna (`unlock()`); bisu/volume mengikuti Pengaturan.
 */
export const MUSIC_IDS = ['halaman', 'belakang', 'tanahbasah', 'malam', 'kabut', 'hujan', 'boss'] as const;
export type MusicId = typeof MUSIC_IDS[number];

export interface TrackDef {
  id: MusicId;
  bpm: number;
  /** Nada dasar (nomor MIDI) dan tangga nada (semitone dari dasar). */
  root: number;
  scale: readonly number[];
  seed: number;
  /** Peluang nada melodi per langkah (0..1). */
  density: number;
  /** Progresi akor per birama: derajat tangga nada sebagai dasar akor (3 nada tersusun per tangga). */
  chords: readonly number[];
  lead: OscillatorType; bass: OscillatorType; pad: OscillatorType;
  /** Volume relatif lead/bass/pad. */
  mix: { lead: number; bass: number; pad: number };
}

export const STEPS_PER_BAR = 8;
export const BARS = 4;
export const LOOP_STEPS = STEPS_PER_BAR * BARS;

export const TRACKS: Readonly<Record<MusicId, TrackDef>> = {
  halaman:    { id: 'halaman',    bpm: 96,  root: 60, scale: [0, 2, 4, 7, 9],  seed: 101, density: 0.62, chords: [0, 3, 4, 3], lead: 'triangle', bass: 'sine',     pad: 'sine',     mix: { lead: 0.9, bass: 0.7, pad: 0.35 } },
  belakang:   { id: 'belakang',   bpm: 82,  root: 62, scale: [0, 2, 4, 7, 9],  seed: 202, density: 0.5,  chords: [0, 4, 3, 2], lead: 'triangle', bass: 'sine',     pad: 'triangle', mix: { lead: 0.8, bass: 0.7, pad: 0.4 } },
  tanahbasah: { id: 'tanahbasah', bpm: 76,  root: 65, scale: [0, 2, 4, 6, 9],  seed: 303, density: 0.45, chords: [0, 2, 4, 1], lead: 'sine',     bass: 'sine',     pad: 'triangle', mix: { lead: 0.9, bass: 0.6, pad: 0.4 } },
  malam:      { id: 'malam',      bpm: 66,  root: 57, scale: [0, 3, 5, 7, 10], seed: 404, density: 0.34, chords: [0, 3, 4, 3], lead: 'sine',     bass: 'sine',     pad: 'triangle', mix: { lead: 0.8, bass: 0.7, pad: 0.45 } },
  kabut:      { id: 'kabut',      bpm: 58,  root: 52, scale: [0, 2, 3, 7, 9],  seed: 505, density: 0.22, chords: [0, 0, 2, 0], lead: 'sine',     bass: 'sine',     pad: 'sine',     mix: { lead: 0.7, bass: 0.6, pad: 0.55 } },
  hujan:      { id: 'hujan',      bpm: 72,  root: 62, scale: [0, 3, 5, 7, 10], seed: 606, density: 0.5,  chords: [0, 2, 3, 4], lead: 'triangle', bass: 'sine',     pad: 'sine',     mix: { lead: 0.75, bass: 0.65, pad: 0.4 } },
  boss:       { id: 'boss',       bpm: 132, root: 57, scale: [0, 1, 4, 5, 7, 8], seed: 707, density: 0.78, chords: [0, 0, 1, 0], lead: 'square',   bass: 'sawtooth', pad: 'sawtooth', mix: { lead: 0.75, bass: 1.0, pad: 0.37 } }
};

const midiHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);
function rng(seed: number): () => number { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Nada MIDI dari derajat (boleh negatif/lebih dari satu oktaf) pada tangga nada. */
export function degreeToMidi(t: TrackDef, degree: number): number {
  const n = t.scale.length, oct = Math.floor(degree / n), idx = ((degree % n) + n) % n;
  return t.root + oct * 12 + t.scale[idx]!;
}

export interface StepNotes { lead: number | null; bass: number | null; pad: number[] | null }

/** Pola penuh satu loop (BARS birama × STEPS_PER_BAR). Murni & deterministik. */
export function buildPattern(t: TrackDef): StepNotes[] {
  const r = rng(t.seed);
  const motif = (): (number | null)[] => Array.from({ length: STEPS_PER_BAR }, (_, i) => (i === 0 || r() < t.density ? Math.floor(r() * (t.scale.length + 2)) - 1 : null));
  const A = motif(), B = motif();
  const out: StepNotes[] = [];
  for (let bar = 0; bar < BARS; bar++) {
    const chordRoot = t.chords[bar % t.chords.length]!;
    const m = bar % 2 === 0 ? A : B.map((d, i) => (d !== null && bar === BARS - 1 && i >= STEPS_PER_BAR - 2 ? d + 1 : d)); // variasi kecil di akhir
    for (let s = 0; s < STEPS_PER_BAR; s++) {
      const d = m[s]!;
      out.push({
        lead: d === null ? null : degreeToMidi(t, d + chordRoot + 5),
        bass: s % 4 === 0 ? degreeToMidi(t, chordRoot - 5) : null,
        pad: s === 0 ? [chordRoot, chordRoot + 2, chordRoot + 4].map((c) => degreeToMidi(t, c)) : null
      });
    }
  }
  return out;
}

export const stepSeconds = (t: TrackDef): number => 60 / t.bpm / 2;
export const loopSeconds = (t: TrackDef): number => stepSeconds(t) * LOOP_STEPS;

/** Penguat bus musik 0..1 dari pengaturan; musik ±3 dB lebih pelan daripada Stage 07 agar efek tetap terdengar (R6; angka di docs/AUDIO-MIX.md). */
export function musicGain(master: number, music: number, muted: boolean): number {
  if (muted) return 0;
  const c = (v: number) => Math.min(100, Math.max(0, Number.isFinite(v) ? v : 0)) / 100;
  return c(master) * c(music) * 0.155;
}

export const DUCK = 0.25;
/** Peredaman singkat (−6 dB) saat fanfare/peringatan gelombang besar agar jelas terdengar. */
export const STINGER_DUCK = 0.5;
export const FADE_SECONDS = 1.6;
const LOOKAHEAD = 0.35;

type Ctor = new () => AudioContext;
const defaultCtor = (): Ctor | undefined => {
  const g = globalThis as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return g.AudioContext ?? g.webkitAudioContext;
};

interface Voice { id: MusicId; def: TrackDef; pattern: StepNotes[]; gain: GainNode; next: number; step: number; retired: boolean }

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private level = 0;
  private ducked = false;
  private stinger = false;
  private stingerTimer: ReturnType<typeof setTimeout> | null = null;
  private voices: Voice[] = [];
  private want: MusicId | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private disposed = false;

  constructor(private ctor: Ctor | undefined = defaultCtor(), private timers: { set: (f: () => void, ms: number) => ReturnType<typeof setInterval>; clear: (t: ReturnType<typeof setInterval>) => void } = { set: (f, ms) => setInterval(f, ms), clear: (t) => clearInterval(t) }) {}

  get unlocked(): boolean { return this.ctx !== null; }
  get current(): MusicId | null { return this.want; }
  /** Jumlah suara yang masih dijadwalkan (tidak termasuk yang sudah pensiun). */
  get activeTracks(): number { return this.voices.filter((v) => !v.retired).length; }
  get isDucked(): boolean { return this.ducked; }

  unlock(): boolean {
    if (this.disposed || !this.ctor) return false;
    if (!this.ctx) {
      try {
        this.ctx = new this.ctor();
        this.bus = this.ctx.createGain(); this.bus.gain.value = this.target(); this.bus.connect(this.ctx.destination);
      } catch { this.ctx = null; return false; }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
    if (this.want) this.start(this.want); // lagu yang diminta sebelum gestur mulai sekarang
    return true;
  }

  private target(): number { return this.level * Math.min(this.ducked ? DUCK : 1, this.stinger ? STINGER_DUCK : 1); }
  private applyBus(): void { if (this.bus && this.ctx) this.bus.gain.setTargetAtTime(this.target(), this.ctx.currentTime, 0.12); }

  setLevels(master: number, music: number, muted: boolean): void { this.level = musicGain(master, music, muted); this.applyBus(); }
  /** Jeda → musik mengecil (bukan berhenti). */
  setPaused(paused: boolean): void { this.ducked = paused; this.applyBus(); }
  /** Redam musik sebentar (ms) lalu naik lagi; dipanggil saat fanfare/peringatan. Pemanggilan berulang memperpanjang, tidak menumpuk. */
  duckFor(ms: number): void {
    if (this.disposed) return;
    this.stinger = true; this.applyBus();
    if (this.stingerTimer) clearTimeout(this.stingerTimer);
    this.stingerTimer = setTimeout(() => { this.stinger = false; this.stingerTimer = null; this.applyBus(); }, Math.max(0, ms));
  }
  get isStingerDucked(): boolean { return this.stinger; }
  /** Tab tersembunyi → suspend; kembali → lanjut. */
  setHidden(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend().catch(() => undefined); else void this.ctx.resume().catch(() => undefined);
  }

  /** Minta lagu; sebelum gestur hanya dicatat. Lagu yang sama tidak diulang. Pergantian memudar silang. */
  play(id: MusicId): void {
    if (this.disposed) return;
    this.want = id;
    if (this.ctx) this.start(id);
  }

  private start(id: MusicId): void {
    const ctx = this.ctx!;
    const live = this.voices.find((v) => !v.retired);
    if (live?.id === id) return;
    const t = ctx.currentTime;
    for (const v of this.voices) if (!v.retired) { v.retired = true; v.gain.gain.setValueAtTime(1, t); v.gain.gain.linearRampToValueAtTime(0, t + FADE_SECONDS); }
    const def = TRACKS[id];
    const gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(1, t + FADE_SECONDS); gain.connect(this.bus!);
    this.voices.push({ id, def, pattern: buildPattern(def), gain, next: t + 0.05, step: 0, retired: false });
    if (!this.timer) this.timer = this.timers.set(() => this.pump(), 100);
    this.pump();
  }

  /** Menjadwalkan nada sampai LOOKAHEAD ke depan. Dipanggil timer; publik agar bisa diuji tanpa timer nyata. */
  pump(): void {
    const ctx = this.ctx; if (!ctx || this.disposed) return;
    const now = ctx.currentTime;
    this.voices = this.voices.filter((v) => !(v.retired && now > v.next + FADE_SECONDS * 2));
    for (const v of this.voices) {
      if (v.retired) continue;
      const dt = stepSeconds(v.def);
      while (v.next < now + LOOKAHEAD) {
        this.playStep(v, v.pattern[v.step % LOOP_STEPS]!, v.next, dt);
        v.next += dt; v.step++;
      }
    }
  }

  private tone(v: Voice, type: OscillatorType, midi: number, at: number, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(midiHz(midi), at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + Math.min(0.04, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(v.gain);
    o.start(at); o.stop(at + dur + 0.03);
  }

  private playStep(v: Voice, n: StepNotes, at: number, dt: number): void {
    const m = v.def.mix;
    if (n.lead !== null) this.tone(v, v.def.lead, n.lead, at, dt * 1.6, 0.5 * m.lead);
    if (n.bass !== null) this.tone(v, v.def.bass, n.bass - 12, at, dt * 3.4, 0.55 * m.bass);
    if (n.pad) for (const p of n.pad) this.tone(v, v.def.pad, p - 12, at, dt * STEPS_PER_BAR * 0.96, 0.18 * m.pad);
  }

  /** Hentikan dengan memudar. */
  stop(): void {
    this.want = null;
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    for (const v of this.voices) if (!v.retired) { v.retired = true; v.gain.gain.setValueAtTime(1, t); v.gain.gain.linearRampToValueAtTime(0, t + FADE_SECONDS); }
  }

  dispose(): void {
    this.disposed = true;
    if (this.stingerTimer) { clearTimeout(this.stingerTimer); this.stingerTimer = null; }
    if (this.timer) { this.timers.clear(this.timer); this.timer = null; }
    const c = this.ctx; this.ctx = null; this.bus = null; this.voices = [];
    if (c) void c.close().catch(() => undefined);
  }
}
