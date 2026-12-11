import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MusicEngine, MUSIC_IDS, TRACKS, buildPattern, loopSeconds, stepSeconds, musicGain, degreeToMidi, LOOP_STEPS, DUCK, FADE_SECONDS, type MusicId } from '../src/game/audio/music';
import { SFX_IDS } from '../src/game/audio/sfx';
import { ENVIRONMENTS } from '../src/game/data/stages';

class P { value = 0; calls: [string, number, number?][] = []; setValueAtTime(v: number, t: number) { this.calls.push(['set', v, t]); return this; } linearRampToValueAtTime(v: number, t: number) { this.calls.push(['lin', v, t]); return this; } exponentialRampToValueAtTime(v: number, t: number) { this.calls.push(['exp', v, t]); return this; } setTargetAtTime(v: number, t: number) { this.calls.push(['target', v, t]); this.value = v; return this; } }
class N { gain = new P(); frequency = new P(); type = ''; connect() { return this; } disconnect() {} start() { Ctx.started++; } stop() {} }
class Ctx {
  static made: Ctx[] = []; static started = 0;
  state: 'suspended' | 'running' | 'closed' = 'suspended'; currentTime = 0; destination = {}; gains: N[] = []; closed = false; suspends = 0; resumes = 0;
  constructor() { Ctx.made.push(this); }
  createGain() { const n = new N(); this.gains.push(n); return n; } createOscillator() { return new N(); }
  resume() { this.resumes++; this.state = 'running'; return Promise.resolve(); } suspend() { this.suspends++; this.state = 'suspended'; return Promise.resolve(); } close() { this.closed = true; this.state = 'closed'; return Promise.resolve(); }
}
const mk = () => { Ctx.made = []; Ctx.started = 0; let cb: (() => void) | null = null; let cleared = 0;
  const e = new MusicEngine(Ctx as never, { set: (f) => { cb = f; return 1 as never; }, clear: () => { cleared++; } });
  return { e, ctx: () => Ctx.made[0]!, tick: () => cb?.(), cleared: () => cleared }; };

describe('Musik latar prosedural (Stage 07 Bagian A)', () => {
  it('ada 7 lagu: satu per lingkungan Stage 06 + satu untuk arena bos; kunci = manifest (satu daftar)', () => {
    expect([...MUSIC_IDS]).toEqual(['halaman', 'belakang', 'tanahbasah', 'malam', 'kabut', 'hujan', 'boss']);
    const manifest = JSON.parse(readFileSync(join(process.cwd(), 'public', 'audio', 'manifest.json'), 'utf8'));
    expect(Object.keys(manifest.music).sort()).toEqual([...MUSIC_IDS].sort());
    for (const id of SFX_IDS) expect(Object.keys(manifest.sfx), id).toContain(id);
    for (const env of ENVIRONMENTS) expect(MUSIC_IDS.includes((env.bossArena ? 'boss' : env.id) as MusicId), env.id).toBe(true);
  });
  it('pola deterministik, berbeda antar lagu, nada terdengar wajar, loop utuh', () => {
    for (const id of MUSIC_IDS) {
      const a = buildPattern(TRACKS[id]), b = buildPattern(TRACKS[id]);
      expect(a).toEqual(b);
      expect(a).toHaveLength(LOOP_STEPS);
      expect(a.filter((s) => s.lead !== null).length, id).toBeGreaterThan(3);
      for (const s of a) for (const m of [s.lead, s.bass, ...(s.pad ?? [])]) if (m !== null) { expect(m).toBeGreaterThan(20); expect(m).toBeLessThan(100); }
      expect(loopSeconds(TRACKS[id])).toBeGreaterThan(6);
    }
    expect(JSON.stringify(buildPattern(TRACKS.halaman))).not.toBe(JSON.stringify(buildPattern(TRACKS.malam)));
  });
  it('lagu bos lebih cepat dan lebih rapat daripada semua lagu tenang', () => {
    for (const id of MUSIC_IDS) if (id !== 'boss') { expect(TRACKS.boss.bpm).toBeGreaterThan(TRACKS[id].bpm); expect(TRACKS.boss.density).toBeGreaterThan(TRACKS[id].density); }
    expect(stepSeconds(TRACKS.boss)).toBeLessThan(stepSeconds(TRACKS.kabut));
  });
  it('degreeToMidi: oktaf naik/turun dan tangga nada berulang', () => {
    const t = TRACKS.halaman;
    expect(degreeToMidi(t, 0)).toBe(t.root); expect(degreeToMidi(t, 5)).toBe(t.root + 12); expect(degreeToMidi(t, -1)).toBe(t.root - 12 + t.scale[4]!);
  });
  it('tidak ada autoplay: tanpa gestur tidak ada AudioContext; play() hanya dicatat lalu dimulai setelah unlock()', () => {
    const { e } = mk(); e.setLevels(80, 70, false);
    e.play('halaman'); e.pump();
    expect(Ctx.made).toHaveLength(0); expect(e.unlocked).toBe(false); expect(e.current).toBe('halaman');
    expect(e.unlock()).toBe(true); expect(Ctx.made).toHaveLength(1);
    expect(e.activeTracks).toBe(1); expect(Ctx.started).toBeGreaterThan(0);
  });
  it('menjadwalkan nada ke depan saat waktu berjalan, tanpa melompat-lompat', () => {
    const { e, ctx } = mk(); e.setLevels(80, 70, false); e.unlock(); e.play('boss');
    const first = Ctx.started; ctx().currentTime = 5; e.pump();
    expect(Ctx.started).toBeGreaterThan(first);
    const after = Ctx.started; e.pump(); expect(Ctx.started).toBe(after);
  });
  it('pergantian lagu memudar silang: lama menuju 0, baru naik ke 1; lagu sama tidak diulang', () => {
    const { e, ctx } = mk(); e.setLevels(80, 70, false); e.unlock(); e.play('halaman');
    const g1 = ctx().gains[1]!; // gain[0] = bus, [1] = lagu pertama
    e.play('halaman'); expect(e.activeTracks).toBe(1);
    ctx().currentTime = 10; e.play('hujan');
    const rampOut = g1.gain.calls.find((c) => c[0] === 'lin' && c[1] === 0)!;
    expect(rampOut[2]).toBeCloseTo(10 + FADE_SECONDS, 5);
    const g2 = ctx().gains.filter((g) => g.gain.calls.some((c) => c[0] === 'lin' && c[1] === 1)).pop()!;
    expect(g2).toBeDefined(); expect(e.activeTracks).toBe(1); expect(e.current).toBe('hujan');
  });
  it('volume: slider musik & utama menentukan level; bisu = 0; musik lebih pelan dari 1', () => {
    expect(musicGain(100, 100, false)).toBeLessThan(0.5);
    expect(musicGain(80, 100, false)).toBeGreaterThan(musicGain(80, 50, false));
    expect(musicGain(80, 0, false)).toBe(0); expect(musicGain(100, 100, true)).toBe(0); expect(musicGain(NaN, 100, false)).toBe(0);
    const { e, ctx } = mk(); e.unlock(); e.setLevels(100, 100, false);
    const bus = ctx().gains[0]!; expect(bus.gain.value).toBeCloseTo(musicGain(100, 100, false), 5);
    e.setLevels(100, 100, true); expect(bus.gain.value).toBe(0);
    e.setLevels(100, 40, false); expect(bus.gain.value).toBeCloseTo(musicGain(100, 40, false), 5);
  });
  it('Jeda mengecilkan musik (ducking), lanjut mengembalikan', () => {
    const { e, ctx } = mk(); e.unlock(); e.setLevels(100, 100, false); const bus = ctx().gains[0]!; const full = bus.gain.value;
    e.setPaused(true); expect(e.isDucked).toBe(true); expect(bus.gain.value).toBeCloseTo(full * DUCK, 5);
    e.setPaused(false); expect(bus.gain.value).toBeCloseTo(full, 5);
  });
  it('tab tersembunyi → suspend; kembali → resume; dispose menutup konteks dan menghentikan timer', () => {
    const { e, ctx, cleared } = mk(); e.unlock(); e.play('malam');
    const r0 = ctx().resumes; e.setHidden(true); expect(ctx().suspends).toBe(1); e.setHidden(false); expect(ctx().resumes).toBe(r0 + 1);
    e.dispose(); expect(ctx().closed).toBe(true); expect(cleared()).toBe(1); expect(() => e.pump()).not.toThrow(); e.play('hujan'); expect(e.activeTracks).toBe(0);
  });
  it('tanpa dukungan Web Audio: aman', () => {
    const e = new MusicEngine(undefined); expect(e.unlock()).toBe(false); expect(() => { e.play('malam'); e.setPaused(true); e.setHidden(true); e.stop(); e.dispose(); }).not.toThrow();
  });
  it('stop() memudarkan lagu aktif', () => {
    const { e, ctx } = mk(); e.unlock(); e.setLevels(80, 70, false); e.play('kabut'); const g = ctx().gains[1]!; ctx().currentTime = 3; e.stop();
    expect(g.gain.calls.some((c) => c[0] === 'lin' && c[1] === 0)).toBe(true); expect(e.activeTracks).toBe(0); expect(e.current).toBeNull();
  });
});
