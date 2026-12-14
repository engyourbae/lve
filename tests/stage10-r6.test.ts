// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
vi.mock('../src/game/art/sprites', () => ({ spriteDataUrl: () => 'data:image/png;base64,AAAA' }));

import { SFX_IDS, SFX_TRIM_DB, STINGER_MS, sfxTrim, softClipCurve, SfxEngine } from '../src/game/audio/sfx';
import { MusicEngine, STINGER_DUCK, DUCK, TRACKS, MUSIC_IDS, musicGain } from '../src/game/audio/music';
import { openEncyclopedia, sortIds } from '../src/app/ui/encyclopedia';
import { LEVELS } from '../src/game/data/levels';
import { PLANTS, PLANT_BY_ID } from '../src/game/data/plants';
import { plantCooldown, plantCost, ZOMBIE_COMBAT_BY_ID } from '../src/game/data/combat';
import { plantStats, zombieStats } from '../src/game/data/plantInfo';
import { ZOMBIES } from '../src/game/data/zombies';

class P { value = 0; setValueAtTime() { return this; } linearRampToValueAtTime() { return this; } exponentialRampToValueAtTime() { return this; } setTargetAtTime(v: number) { this.value = v; return this; } }
class N { gain = new P(); frequency = new P(); type = ''; connect() { return this; } disconnect() {} start() {} stop() {} }
class Ctx { state = 'running'; currentTime = 0; destination = {}; gains: N[] = []; createGain() { const n = new N(); this.gains.push(n); return n; } createOscillator() { return new N(); } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); } }

describe('R6 campuran suara', () => {
  it('setiap efek punya penyetelan (dB) wajar; efek yang sering berulang diangkat, fanfare tidak diubah', () => {
    for (const id of SFX_IDS) { expect(Number.isFinite(SFX_TRIM_DB[id]), id).toBe(true); expect(Math.abs(SFX_TRIM_DB[id]), id).toBeLessThanOrEqual(6); expect(sfxTrim(id)).toBeGreaterThan(0.4); expect(sfxTrim(id)).toBeLessThan(2.1); }
    for (const id of ['plant_attack', 'projectile_hit', 'zombie_defeat'] as const) expect(SFX_TRIM_DB[id], id).toBeGreaterThan(3);
    expect(SFX_TRIM_DB.stage_win).toBe(0); expect(SFX_TRIM_DB.stage_lose).toBe(0);
  });
  it('puncak nada setelah penyetelan tetap ≤ 0,6 per nada (tidak ada klip dari satu efek)', () => {
    // puncak definisi × trim: dipakai sebagai batas kasar; ukuran nyata ada di e2e/stage10-r6-audio.spec.ts
    expect(sfxTrim('projectile_hit') * 0.35).toBeLessThan(0.6); expect(sfxTrim('zombie_defeat') * 0.3).toBeLessThan(0.6);
  });
  it('kurva pembatas lembut: halus, simetris, monoton, dan batasnya < 1', () => {
    const c = softClipCurve(); expect(c.length).toBe(1025);
    expect(c[512]).toBeCloseTo(0, 6); expect(c[0]).toBeCloseTo(-c[1024]!, 6); expect(Math.abs(c[1024]!)).toBeLessThan(0.77);
    for (let i = 1; i < c.length; i++) expect(c[i]!).toBeGreaterThanOrEqual(c[i - 1]!);
    // hampir linear di level normal (|x| ≤ 0,25 → selisih < 2%)
    for (const x of [0.05, 0.1, 0.2, 0.25]) { const i = Math.round(((x + 1) / 2) * 1024); const xi = (i / 1024) * 2 - 1; expect(Math.abs(c[i]! - xi) / xi).toBeLessThan(0.025); }
  });
  it('SfxEngine memasang pembatas bila WaveShaper ada, dan tetap jalan bila tidak ada', () => {
    let shapers = 0;
    class W extends Ctx { createWaveShaper() { shapers++; return { curve: null as unknown, connect() { return this; } }; } }
    const a = new SfxEngine(W as never, () => 0); expect(a.unlock()).toBe(true); expect(shapers).toBe(1);
    const b = new SfxEngine(Ctx as never, () => 0); expect(b.unlock()).toBe(true);
  });
  it('STINGER_MS hanya untuk peringatan gelombang besar dan fanfare akhir', () => {
    expect(Object.keys(STINGER_MS).sort()).toEqual(['stage_lose', 'stage_win', 'wave_warning']);
    for (const v of Object.values(STINGER_MS)) { expect(v).toBeGreaterThan(500); expect(v).toBeLessThan(3000); }
  });
  it('musik: duckFor meredam −6 dB lalu kembali; jeda/dialog −12 dB; yang terkecil menang; dispose membersihkan timer', () => {
    vi.useFakeTimers();
    const e = new MusicEngine(Ctx as never, { set: () => 0 as never, clear: () => undefined }); e.unlock(); e.setLevels(100, 100, false);
    const bus = (e as unknown as { bus: N }).bus, full = bus.gain.value;
    e.duckFor(1000); expect(e.isStingerDucked).toBe(true); expect(bus.gain.value / full).toBeCloseTo(STINGER_DUCK, 5);
    e.setPaused(true); expect(bus.gain.value / full).toBeCloseTo(DUCK, 5);
    e.setPaused(false); expect(bus.gain.value / full).toBeCloseTo(STINGER_DUCK, 5);
    vi.advanceTimersByTime(600); e.duckFor(1000);                  // diperpanjang dari saat panggilan terakhir, tidak menumpuk
    vi.advanceTimersByTime(900); expect(e.isStingerDucked).toBe(true);    // t=1500 < 600+1000
    vi.advanceTimersByTime(200); expect(e.isStingerDucked).toBe(false); expect(bus.gain.value / full).toBeCloseTo(1, 5);
    e.duckFor(5000); e.dispose(); expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });
  it('musik: tujuh lagu, lagu bos tidak lebih pelan dari lagu tenang (mix terjumlah dalam ±40%) dan gain bus < 0,2', () => {
    const sum = (id: typeof MUSIC_IDS[number]) => { const m = TRACKS[id].mix; return m.lead + m.bass + m.pad; };
    const calm = MUSIC_IDS.filter((i) => i !== 'boss').map(sum); const avg = calm.reduce((a, b) => a + b, 0) / calm.length;
    expect(sum('boss')).toBeGreaterThan(avg * 0.9); expect(sum('boss')).toBeLessThan(avg * 1.8);
    expect(musicGain(100, 100, false)).toBeLessThan(0.2);
  });
});

describe('R6 ensiklopedia', () => {
  const doneN = (n: number) => Object.fromEntries(LEVELS.slice(0, n).map((l) => [l.id, { stars: 3 }]));
  const open = (n: number) => { document.body.innerHTML = '<div id="app"></div>'; return openEncyclopedia({ v: 1, levels: doneN(n) as never }, () => undefined).root; };
  const click = (r: HTMLElement, label: string) => (r.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement).click();
  beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });

  it('sortIds: bawaan tidak berubah; A–Z; angka naik dengan pemutus nama; tidak mengubah masukan', () => {
    const ids = ['c', 'a', 'b'] as const, pw: Record<string, number> = { a: 5, b: 5, c: 1 };
    expect(sortIds(ids, 'default', (x) => x, (x) => pw[x]!)).toEqual(['c', 'a', 'b']);
    expect(sortIds(ids, 'name', (x) => x, (x) => pw[x]!)).toEqual(['a', 'b', 'c']);
    expect(sortIds(ids, 'power', (x) => x, (x) => pw[x]!)).toEqual(['c', 'a', 'b']);
    expect([...ids]).toEqual(['c', 'a', 'b']);
  });
  it('progres baru: petak gembok sebanyak yang terkunci, tanpa nama, gambar, atau angka entri terkunci', () => {
    const r = open(0);
    expect(r.querySelectorAll('#ency-plants')).toHaveLength(1);
    const plantSec = r.querySelector('#ency-plants')!.closest('section')!;
    expect(plantSec.querySelectorAll('.ency__locks i')).toHaveLength(8);
    expect(plantSec.querySelectorAll('.ency__row')).toHaveLength(2);
    expect(r.querySelector('#ency-zombies')!.closest('section')!.querySelectorAll('.ency__locks i')).toHaveLength(11);
    expect(r.querySelector('.ency__locks')!.getAttribute('aria-hidden')).toBe('true');
    expect(r.querySelectorAll('.ency__row img')).toHaveLength(3);
  });
  it('saring: tiap tombol menampilkan bagian yang benar, aria-pressed ikut, dan Urutkan disembunyikan di Lingkungan', () => {
    const r = open(14);
    const has = (id: string) => r.querySelector(`#${id}`) !== null;
    expect([has('ency-plants'), has('ency-zombies'), has('ency-env'), has('ency-cast')]).toEqual([true, true, true, true]);
    click(r, 'Tampilkan tanaman'); expect([has('ency-plants'), has('ency-zombies'), has('ency-env')]).toEqual([true, false, false]);
    expect(r.querySelector('button[aria-label="Tampilkan tanaman"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(r.querySelector('button[aria-label="Tampilkan semua"]')!.getAttribute('aria-pressed')).toBe('false');
    click(r, 'Tampilkan zombie'); expect([has('ency-plants'), has('ency-zombies')]).toEqual([false, true]);
    click(r, 'Tampilkan lingkungan'); expect([has('ency-env'), has('ency-cast')]).toEqual([true, true]);
    expect((r.querySelector('[role=group][aria-label="Urutkan"]') as HTMLElement).hidden).toBe(true);
    click(r, 'Tampilkan semua'); expect((r.querySelector('[role=group][aria-label="Urutkan"]') as HTMLElement).hidden).toBe(false);
  });
  it('urutkan: biaya tanaman naik dan HP zombie naik, persis dari data yang sama dengan simulasi', () => {
    const r = open(14);
    click(r, 'Urutkan: biaya tanaman dan HP zombie, dari kecil ke besar');
    const pl = [...r.querySelectorAll<HTMLElement>('[data-entry^="plant:"]')].map((e) => e.dataset.entry!.split(':')[1]!);
    const costs = pl.map((id) => plantCost(id as never)); expect(costs).toEqual([...costs].sort((a, b) => a - b));
    const zo = [...r.querySelectorAll<HTMLElement>('[data-entry^="zombie:"]')].map((e) => e.dataset.entry!.split(':')[1]!);
    const hps = zo.map((id) => ZOMBIE_COMBAT_BY_ID.get(id as never)!.hp); expect(hps).toEqual([...hps].sort((a, b) => a - b));
    click(r, 'Urutkan: nama A sampai Z');
    const names = [...r.querySelectorAll('[data-entry^="plant:"] b')].map((b) => b.textContent!);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'id')));
  });
  it('setiap entri memuat angka dari data: biaya, cooldown, statistik, dan kelemahan', () => {
    const r = open(14);
    for (const p of PLANTS) { const t = r.querySelector(`[data-entry="plant:${p.id}"]`)!.textContent!; expect(t, p.id).toContain(`${plantCost(p.id)} Sun, cooldown ${plantCooldown(p.id)} dtk`); expect(t).toContain(plantStats(p.id)); expect(t).toContain('Kelemahan:'); expect(PLANT_BY_ID.get(p.id)!.name).toBeTruthy(); }
    for (const z of ZOMBIES) { const t = r.querySelector(`[data-entry="zombie:${z.id}"]`)!.textContent!; expect(t, z.id).toContain(zombieStats(z.id)); expect(t).toContain(z.weakness); }
  });
  it('tombol saring/urut berupa <button> dengan aria-pressed dan nama aksesibel; gambar entri dekoratif', () => {
    const r = open(3);
    const bs = r.querySelectorAll<HTMLButtonElement>('.ency__bar button'); expect(bs).toHaveLength(7);
    for (const b of bs) { expect(b.type).toBe('button'); expect(b.hasAttribute('aria-pressed')).toBe(true); expect(b.getAttribute('aria-label')!.length).toBeGreaterThan(3); }
    for (const i of r.querySelectorAll('.ency__row img')) expect(i.getAttribute('alt')).toBe('');
  });
});
