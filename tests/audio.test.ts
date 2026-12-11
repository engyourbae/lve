import { describe, it, expect } from 'vitest';
import { SfxEngine, SFX_DEFS, sfxForEvent, sfxGain, MAX_VOICES, type SfxId } from '../src/game/audio/sfx';
import type { GameEvent } from '../src/game/sim/types';

/** AudioContext palsu untuk menguji aturan (autoplay, volume, bisu) tanpa perangkat audio. */
class FakeParam { value = 0; setValueAtTime() { return this; } exponentialRampToValueAtTime() { return this; } setTargetAtTime(v: number) { this.value = v; return this; } }
class FakeNode { gain = new FakeParam(); frequency = new FakeParam(); Q = new FakeParam(); type = ''; buffer: unknown = null; onended: (() => void) | null = null;
  connect() { return this; } disconnect() {} start() { FakeCtx.started++; } stop() {} }
class FakeCtx {
  static created = 0; static started = 0;
  state: 'suspended' | 'running' = 'suspended'; currentTime = 0; sampleRate = 8000; destination = {};
  constructor() { FakeCtx.created++; }
  createGain() { return new FakeNode(); } createOscillator() { return new FakeNode(); } createBufferSource() { return new FakeNode(); } createBiquadFilter() { return new FakeNode(); }
  createBuffer(_c: number, n: number) { return { getChannelData: () => new Float32Array(n) }; }
  resume() { this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); } close() { return Promise.resolve(); }
}
const mk = (t = { now: 0 }) => { FakeCtx.created = 0; FakeCtx.started = 0; return { e: new SfxEngine(FakeCtx as never, () => t.now), t }; };

describe('Audio dasar Stage 06', () => {
  it('tidak ada autoplay: AudioContext baru dibuat setelah unlock() dari gestur', () => {
    const { e } = mk(); e.setLevels(80, 80, false);
    expect(FakeCtx.created).toBe(0);
    expect(e.play('plant_place')).toBe(false); expect(e.unlocked).toBe(false); expect(FakeCtx.created).toBe(0);
    expect(e.unlock()).toBe(true); expect(e.unlocked).toBe(true); expect(FakeCtx.created).toBe(1);
    e.unlock(); expect(FakeCtx.created).toBe(1);
  });
  it('setelah unlock suara diputar; volume nol/bisu tidak memutar apa pun', () => {
    const { e, t } = mk(); e.unlock();
    e.setLevels(80, 80, false); expect(e.play('sun_collect')).toBe(true);
    t.now += 1000; e.setLevels(80, 80, true); expect(e.play('sun_collect')).toBe(false);
    t.now += 1000; e.setLevels(0, 80, false); expect(e.play('sun_collect')).toBe(false);
    t.now += 1000; e.setLevels(80, 0, false); expect(e.play('sun_collect')).toBe(false);
  });
  it('rumus volume mengikuti Pengaturan (utama × efek) dan bisu = 0', () => {
    expect(sfxGain(100, 100, false)).toBeGreaterThan(sfxGain(50, 100, false));
    expect(sfxGain(100, 50, false)).toBeGreaterThan(sfxGain(100, 25, false));
    expect(sfxGain(100, 100, true)).toBe(0);
    expect(sfxGain(Number.NaN, 100, false)).toBe(0);
    expect(sfxGain(500, 500, false)).toBe(sfxGain(100, 100, false));
  });
  it('pembatas laju: id yang sama tidak diputar berulang terlalu cepat', () => {
    const { e, t } = mk(); e.unlock(); e.setLevels(80, 80, false);
    expect(e.play('plant_attack')).toBe(true); expect(e.play('plant_attack')).toBe(false);
    t.now += 200; expect(e.play('plant_attack')).toBe(true);
  });
  it('jumlah suara serentak dibatasi', () => {
    const { e, t } = mk(); e.unlock(); e.setLevels(80, 80, false);
    const ids: SfxId[] = ['plant_place', 'sun_collect', 'plant_attack', 'projectile_hit', 'zombie_defeat', 'wave_warning', 'guard_launch', 'stage_win', 'stage_lose'];
    for (let i = 0; i < 30; i++) { for (const id of ids) { t.now += 5000; e.play(id); } }
    expect(e.activeVoices).toBeLessThanOrEqual(MAX_VOICES + 4);
  });
  it('peristiwa sim → efek yang benar; hal lain diam', () => {
    const ev = (e: GameEvent) => sfxForEvent(e);
    expect(ev({ type: 'plant-placed', id: 1, plant: 'barabiji', row: 0, col: 0, cost: 100 })).toBe('plant_place');
    expect(ev({ type: 'sun-collected', id: 1, value: 25, x: 0, y: 0 })).toBe('sun_collect');
    expect(ev({ type: 'projectile-fired', id: 1, from: 2, row: 0, x: 1 })).toBe('plant_attack');
    expect(ev({ type: 'projectile-hit', id: 1, zombie: 2, damage: 1, row: 0, x: 1 })).toBe('projectile_hit');
    expect(ev({ type: 'zombie-defeated', id: 1, zid: 'abdul', row: 0, x: 1, by: 'projectile' })).toBe('zombie_defeat');
    expect(ev({ type: 'wave-started', wave: 5, total: 8, big: true })).toBe('wave_warning');
    expect(ev({ type: 'wave-started', wave: 2, total: 8, big: false })).toBeNull();
    expect(ev({ type: 'paused', paused: true })).toBeNull();
  });
  it('semua definisi suara valid (durasi & volume wajar, tanpa berkas eksternal)', () => {
    for (const [id, tones] of Object.entries(SFX_DEFS)) {
      expect(tones.length, id).toBeGreaterThan(0);
      for (const tn of tones) { expect(tn.dur).toBeGreaterThan(0); expect(tn.dur).toBeLessThan(1.5); expect(tn.vol).toBeGreaterThan(0); expect(tn.vol).toBeLessThanOrEqual(0.6); }
    }
  });
  it('tanpa dukungan Web Audio: tidak melempar galat', () => {
    const e = new SfxEngine(undefined); expect(e.supported).toBe(false); expect(e.unlock()).toBe(false); expect(e.play('sun_collect')).toBe(false);
  });
});
