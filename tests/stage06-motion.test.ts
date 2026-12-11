import { describe, it, expect } from 'vitest';
import { motionPolicy, hopLift, totalParticleBudget, MAX_ACTIVE_PARTICLES, PARTICLE_BUDGET } from '../src/game/systems/motion';
import { FxPool } from '../src/game/systems/fxPool';
import { WeatherSystem, weatherCounts } from '../src/game/systems/weather';
import { RippleSystem } from '../src/game/systems/ripples';
import { PorchView, moodFor, PORCH_SLOTS } from '../src/game/views/PorchView';
import { computeLayout, bottomPadFor, progressBarHeightFor } from '../src/game/systems/layout';
import { ENVIRONMENTS } from '../src/game/data/stages';
import { NPCS } from '../src/game/data/npcs';

/** Scene palsu: mencatat objek yang dibuat dan visibilitasnya. */
function fakeScene() {
  const made: FakeImg[] = [];
  class FakeImg {
    visible = true; alpha = 1; x = 0; y = 0; tex = '';
    constructor(x: number, y: number, key: string) { this.x = x; this.y = y; this.tex = key; made.push(this); }
    setDepth() { return this; } setVisible(v: boolean) { this.visible = v; return this; } setAlpha(a: number) { this.alpha = a; return this; }
    setScale() { return this; } setTint() { return this; } setPosition(x: number, y: number) { this.x = x; this.y = y; return this; }
    setY(y: number) { this.y = y; return this; } setTexture(k: string) { this.tex = k; return this; } setOrigin() { return this; } setDisplaySize() { return this; }
    setBlendMode() { return this; } destroy() {}
  }
  return { scene: { add: { image: (x: number, y: number, k: string) => new FakeImg(x, y, k) } } as never, made };
}
const layout = computeLayout(844, 350);

describe('Reduced motion (Stage 06 Bagian 0.3)', () => {
  it('kebijakan: reduced motion mematikan partikel, getar, lompatan, gerak cuaca, denyut, fade', () => {
    const p = motionPolicy(true, true);
    expect(p).toEqual({ particles: false, shake: false, laneHop: false, ambientMotion: false, pulse: false, fade: false, rings: false });
    const n = motionPolicy(false, true);
    expect(Object.values(n).every(Boolean)).toBe(true);
    expect(motionPolicy(false, false).shake).toBe(false); // pengaturan getar tetap berlaku
  });
  it('FxPool: dengan reduced motion TIDAK ada partikel yang aktif; tanpa reduced ada', () => {
    const { scene } = fakeScene(); const fx = new FxPool(scene);
    fx.burst(10, 10, { tint: 1, count: 20, speed: 50, size: 10 }, true);
    expect(fx.active).toBe(0);
    fx.burst(10, 10, { tint: 1, count: 20, speed: 50, size: 10 }, false);
    expect(fx.active).toBe(20);
  });
  it('tidak ada lompatan lajur beranimasi dan tidak ada getar: tinggi lompat selalu 0', () => {
    for (const k of [0, 0.25, 0.5, 0.75, 1]) expect(hopLift(k, true)).toBe(0);
    expect(hopLift(0.5, false)).toBeLessThan(0);
  });
  it('cuaca: partikel hujan/daun/bara/kunang-kunang disembunyikan, kabut tinggal selubung diam', () => {
    for (const kind of ['rain', 'fireflies', 'embers', 'wind'] as const) {
      const { scene, made } = fakeScene(); const w = new WeatherSystem(scene, kind, layout, true);
      w.update(16, motionPolicy(true, true), false);
      expect(made.length, kind).toBeGreaterThan(0);
      expect(made.every((m) => !m.visible), kind).toBe(true);
      w.update(16, motionPolicy(false, true), false);
      expect(made.every((m) => m.visible), kind).toBe(true);
    }
    const { scene, made } = fakeScene(); const mist = new WeatherSystem(scene, 'mist', layout);
    mist.update(16, motionPolicy(true, true), false);
    const x0 = made.map((m) => m.x); mist.update(500, motionPolicy(true, true), false);
    expect(made.every((m) => m.visible)).toBe(true);        // selubung kabut tetap terlihat
    expect(made.map((m) => m.x)).toEqual(x0);                // ...tetapi tidak bergerak
  });
  it('riak hujan tidak muncul saat reduced motion', () => {
    const { scene, made } = fakeScene(); const r = new RippleSystem(scene, layout, [[1, 2]], true);
    r.update(1000, motionPolicy(true, true), false); r.update(1000, motionPolicy(true, true), false);
    expect(made.every((m) => !m.visible)).toBe(true);
    r.update(300, motionPolicy(false, true), false);
    expect(made.some((m) => m.visible)).toBe(true);
  });
  it('NPC teras: tidak bergoyang/mengintip saat reduced motion, tetapi tetap tampil', () => {
    const { scene, made } = fakeScene(); const porch = new PorchView(scene, layout, 0);
    expect(porch.count).toBe(PORCH_SLOTS.length);
    const y0 = made.map((m) => m.y);
    porch.update(900, 16, motionPolicy(true, true), false);
    expect(made.map((m) => m.y)).toEqual(y0);
    expect(made.every((m) => m.visible)).toBe(true);
    porch.update(900, 16, motionPolicy(false, true), false);
    expect(made.some((m, i) => m.y !== y0[i])).toBe(true);
  });
});

describe('Batas partikel (maks 120 aktif)', () => {
  it('jumlah anggaran seluruh kolam ≤ 120', () => {
    expect(totalParticleBudget()).toBeLessThanOrEqual(MAX_ACTIVE_PARTICLES);
    expect(PARTICLE_BUDGET.burst + PARTICLE_BUDGET.weather + PARTICLE_BUDGET.ripples).toBe(totalParticleBudget());
  });
  it('FxPool tidak pernah melebihi ukurannya walau diminta berlebihan', () => {
    const { scene } = fakeScene(); const fx = new FxPool(scene);
    for (let i = 0; i < 50; i++) fx.burst(0, 0, { tint: 1, count: 30, speed: 10, size: 5 }, false);
    expect(fx.active).toBe(PARTICLE_BUDGET.burst);
  });
  it('cuaca di setiap lingkungan dan setiap ukuran layar ≤ anggaran cuaca; total dengan riak & ledakan ≤ 120', () => {
    for (const [w, h] of [[844, 350], [800, 360], [915, 412], [1280, 720]] as const) {
      const l = computeLayout(w, h);
      for (const e of ENVIRONMENTS) {
        const n = weatherCounts(e.weather, e.ambience.leaves, l.width, l.height);
        expect(n, `${e.id} ${w}x${h}`).toBeLessThanOrEqual(PARTICLE_BUDGET.weather);
        const { scene, made } = fakeScene(); new WeatherSystem(scene, e.weather, l, e.ambience.leaves);
        expect(made.length).toBe(n);
        const rip = fakeScene(); new RippleSystem(rip.scene, l, [], e.weather === 'rain');
        expect(n + (e.weather === 'rain' ? rip.made.length : 0) + PARTICLE_BUDGET.burst, `${e.id}`).toBeLessThanOrEqual(MAX_ACTIVE_PARTICLES);
      }
    }
  });
});

describe('NPC Rumah Wak We (Bagian E)', () => {
  it('3 karakter: Wak We, anggota keluarga, hewan peliharaan; punya nama & sifat', () => {
    expect(NPCS.map((n) => n.id)).toEqual(['wakwe', 'nia', 'belang']);
    for (const n of NPCS) { expect(n.name.length).toBeGreaterThan(1); expect(n.trait.length).toBeGreaterThan(10); }
  });
  it('ekspresi berbeda untuk kejadian berbeda; menang/kalah menetap; tidak memengaruhi sim', () => {
    expect(moodFor({ type: 'stage-won', stats: {} as never, time: 1 } as never)).toEqual({ mood: 'happy', ms: 0, hold: true });
    expect(moodFor({ type: 'stage-lost', row: 1, stats: {} as never, time: 1 } as never)?.mood).toBe('sad');
    expect(moodFor({ type: 'wave-started', wave: 5, total: 8, big: true })?.mood).toBe('scared');
    expect(moodFor({ type: 'wave-started', wave: 2, total: 8, big: false })).toBeNull();
    expect(moodFor({ type: 'paused', paused: true })).toBeNull();
  });
  it('Belang saja yang terkejut & melompat saat gerobak meluncur (Stage 07); reduced motion: ekspresi berubah, tanpa lompatan', () => {
    const ev = { type: 'guard-triggered', row: 2 } as never;
    expect(moodFor(ev)?.only).toEqual(['belang']);
    const run = (reduced: boolean) => {
      const { scene, made } = fakeScene(); const porch = new PorchView(scene, layout, 0);
      porch.handle(ev);
      expect(porch.moods()).toEqual(['calm', 'calm', 'scared']);
      const ys: number[] = []; for (let t = 0; t < 480; t += 40) { porch.update(1000 + t, 40, motionPolicy(reduced, true), false); ys.push(made[2]!.y); }
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(run(false)).toBeGreaterThan(layout.ch * 0.1);
    expect(run(true)).toBe(0);
  });
  it('porch bereaksi pada peristiwa dan kembali tenang; ekspresi menang menetap', () => {
    const { scene } = fakeScene(); const porch = new PorchView(scene, layout, 0);
    porch.handle({ type: 'wave-started', wave: 5, total: 8, big: true });
    expect(porch.moods()).toEqual(['scared', 'scared', 'scared']);
    porch.update(100, 3000, motionPolicy(false, true), false);
    expect(porch.moods()).toEqual(['calm', 'calm', 'calm']);
    porch.handle({ type: 'stage-won', stats: {} as never, time: 1 } as never);
    porch.handle({ type: 'wave-started', wave: 6, total: 8, big: true });
    expect(porch.moods()[0]).toBe('happy');
  });
});

describe('Tata letak landscape (temuan uji HP)', () => {
  it('papan tidak tumpang tindih bar progres di semua ukuran uji', () => {
    for (const [w, h] of [[844, 350], [800, 360], [915, 412], [1280, 720]] as const) {
      const l = computeLayout(w, h);
      expect(l.y0 + l.boardH + progressBarHeightFor(h), `${w}x${h}`).toBeLessThanOrEqual(h);
      expect(bottomPadFor(h)).toBeGreaterThanOrEqual(progressBarHeightFor(h));
      expect(l.ch, `${w}x${h}`).toBeGreaterThanOrEqual(46);
    }
  });
});
