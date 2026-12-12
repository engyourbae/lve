import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../src/game/art/sprites', () => ({ spriteDataUrl: () => 'data:image/png;base64,AAAA' }));

import { PLANTS } from '../src/game/data/plants';
import { ZOMBIES } from '../src/game/data/zombies';
import { PLANT_COMBAT_BY_ID, ZOMBIE_COMBAT_BY_ID } from '../src/game/data/combat';
import { LEVELS } from '../src/game/data/levels';
import { PLANT_TIPS, ZOMBIE_TIPS, introItems, seenKey } from '../src/game/data/tips';
import { wakweMapComment } from '../src/game/data/wakwe';
import { zombieStats } from '../src/game/data/plantInfo';
import { freshProgress, hasSeen, knownZombies, markSeen, parseProgress, ProgressStore, PROGRESS_KEY, unlockedPlants } from '../src/app/progress';
import type { KV } from '../src/app/storage';
import { buildShell } from '../src/app/shell';
import { stagesScreen } from '../src/app/screens/stages';
import { cardsScreen } from '../src/app/screens/cards';
import { openEncyclopedia } from '../src/app/ui/encyclopedia';
import { npcPortrait } from '../src/app/ui/npcView';
import type { AppCtx } from '../src/app/router';

class MemKV implements KV {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); }
}
const levelsDone = (n: number): Record<string, { stars: number }> => Object.fromEntries(LEVELS.slice(0, n).map((l) => [l.id, { stars: 3 }]));

beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });

describe('C2 tips pengenalan', () => {
  it('setiap tanaman dan zombie punya tip; angka di tip sama dengan data tempur', () => {
    for (const p of PLANTS) expect(PLANT_TIPS[p.id].length, p.id).toBeGreaterThan(20);
    for (const z of ZOMBIES) expect(ZOMBIE_TIPS[z.id].length, z.id).toBeGreaterThan(20);
    const num = (n: number): string => String(n).replace('.', ',');
    for (const id of ['pakuperisai', 'lutio'] as const) expect(PLANT_TIPS[id]).toContain(String(PLANT_COMBAT_BY_ID.get(id)!.hp));
    const sp = PLANT_COMBAT_BY_ID.get('suryasprout')!; if (sp.kind !== 'producer') throw new Error();
    expect(PLANT_TIPS.suryasprout).toContain(`${sp.value} Sun tiap ${sp.every}`);
    const bb = PLANT_COMBAT_BY_ID.get('barabiji')!; if (bb.kind !== 'shooter') throw new Error();
    expect(PLANT_TIPS.barabiji).toContain(`${bb.damage} damage tiap ${num(bb.interval)}`);
    const nang = PLANT_COMBAT_BY_ID.get('meriamnangka')!; if (nang.kind !== 'strike') throw new Error();
    expect(PLANT_TIPS.meriamnangka).toContain(`${nang.damage} damage`); expect(PLANT_TIPS.meriamnangka).toContain(`${nang.interval} dtk`);
    const lu = PLANT_COMBAT_BY_ID.get('lutio')!; if (lu.kind !== 'strike' || !lu.ult) throw new Error();
    expect(PLANT_TIPS.lutio).toContain(`${lu.ult.damage} damage tiap ${lu.ult.every} dtk`);
    for (const id of ['abdul', 'udin', 'joko', 'siti', 'pakrt', 'bangjago', 'boskampung'] as const) expect(ZOMBIE_TIPS[id], id).toContain(String(ZOMBIE_COMBAT_BY_ID.get(id)!.hp));
    const budi = ZOMBIE_COMBAT_BY_ID.get('budi')!.ability!; if (budi.kind !== 'shield') throw new Error();
    expect(ZOMBIE_TIPS.budi).toContain(String(budi.hp));
    const tono = ZOMBIE_COMBAT_BY_ID.get('tono')!.ability!; if (tono.kind !== 'armor') throw new Error();
    expect(ZOMBIE_TIPS.tono).toContain(String(tono.hp));
    const slam = ZOMBIE_COMBAT_BY_ID.get('boskampung')!.ability!; if (slam.kind !== 'slam') throw new Error();
    expect(ZOMBIE_TIPS.boskampung).toContain(`${slam.damage} damage`); expect(ZOMBIE_TIPS.boskampung).toContain(`${slam.every} dtk`);
    const aura = ZOMBIE_COMBAT_BY_ID.get('pakrt')!.ability!; if (aura.kind !== 'aura') throw new Error();
    expect(ZOMBIE_TIPS.pakrt).toContain(`${Math.round((aura.speed - 1) * 100)}%`);
  });
  it('level 1-1 (tutorial dasar), bab 2, dan Survival tidak punya pengenalan; level lain mengenalkan yang barunya sekali', () => {
    const none = () => false;
    expect(introItems(LEVELS[0]!, none)).toEqual([]);
    for (const l of LEVELS.filter((x) => x.chapter === 2)) expect(introItems(l, none), l.id).toEqual([]);
    expect(introItems({ ...LEVELS[1]!, mode: 'survival' }, none)).toEqual([]);
    const l2 = introItems(LEVELS[1]!, none);
    expect(l2.map((i) => i.key)).toEqual(['plant:pakuperisai', 'zombie:udin']);
    expect(introItems(LEVELS[1]!, (k) => k === 'plant:pakuperisai').map((i) => i.id)).toEqual(['udin']);
    expect(introItems(LEVELS[1]!, () => true)).toEqual([]);
    // setiap level 1-2…1-7 mengenalkan sesuatu, dan semua tanaman/zombie (selain 1-1) terkenalkan tepat sekali
    const all = LEVELS.slice(1, 7).flatMap((l) => introItems(l, none).map((i) => i.key));
    expect(new Set(all).size).toBe(all.length);
    for (const l of LEVELS.slice(1, 7)) expect(introItems(l, none).length, l.id).toBeGreaterThan(0);
    for (const p of PLANTS) if (p.id !== 'suryasprout' && p.id !== 'barabiji') expect(all).toContain(seenKey.plant(p.id));
    for (const z of ZOMBIES) if (z.id !== 'abdul') expect(all).toContain(seenKey.zombie(z.id));
  });
});

describe('C1 komentar Wak We', () => {
  it('menyesuaikan progres: baru, tengah bab 1, bab 1 selesai, bab 2, semua selesai', () => {
    expect(wakweMapComment({})).toContain('1-1');
    expect(wakweMapComment(levelsDone(2))).toContain('1-3');
    expect(wakweMapComment({ '1-1': { stars: 1 } })).toMatch(/1 bintang/);
    expect(wakweMapComment(levelsDone(7))).toContain('Bab 2');
    expect(wakweMapComment(levelsDone(9))).toContain('2-3');
    expect(wakweMapComment(levelsDone(14))).toContain('Survival');
    expect(wakweMapComment({ ...levelsDone(14), '2-4': { stars: 1 } })).toContain('bintang yang kurang');
  });
  it('komentar singkat (muat di peta 844×350) dan tidak pernah kosong untuk progres apa pun', () => {
    for (let n = 0; n <= LEVELS.length; n++) {
      const t = wakweMapComment(levelsDone(n));
      expect(t.length, `n=${n}`).toBeGreaterThan(10); expect(t.length, `n=${n}`).toBeLessThanOrEqual(110);
    }
  });
});

describe('progres: "sudah dilihat" (skema tetap v1)', () => {
  it('simpanan lama tanpa kunci seen tetap terbaca; kunci rusak/tak dikenal dibuang; duplikat dibuang', () => {
    expect(parseProgress({ v: 1, levels: { '1-1': { stars: 2 } } }).seen).toBeUndefined();
    const p = parseProgress({ v: 1, levels: {}, seen: ['plant:lutio', 'plant:lutio', 'zombie:xx', 7, null, 'level:2-3', 'plant:'] });
    expect(p.seen).toEqual(['plant:lutio', 'level:2-3']);
    expect(parseProgress({ v: 1, levels: {}, seen: 'plant:lutio' }).seen).toBeUndefined();
    expect(parseProgress({ v: 1, levels: {}, seen: [] }).seen).toBeUndefined();
  });
  it('markSeen idempoten dan tidak mengubah objek lama; ProgressStore menyimpan dan aman bila penyimpanan rusak', () => {
    const p0 = freshProgress();
    const p1 = markSeen(p0, ['plant:lutio', 'plant:lutio', 'bukan-kunci']);
    expect(p0.seen).toBeUndefined(); expect(p1.seen).toEqual(['plant:lutio']);
    expect(markSeen(p1, ['plant:lutio'])).toBe(p1);
    const kv = new MemKV(); const s = new ProgressStore(kv);
    s.see(['zombie:udin']); s.win('1-1', 0, 0, 90);
    expect(new ProgressStore(kv).hasSeen('zombie:udin')).toBe(true);
    expect(JSON.parse(kv.getItem(PROGRESS_KEY)!).seen).toEqual(['zombie:udin']);   // recordWin mempertahankan seen
    const boom: KV = { getItem() { throw new Error('x'); }, setItem() { throw new Error('y'); }, removeItem() { throw new Error('z'); } };
    const b = new ProgressStore(boom); expect(() => b.see(['plant:lutio'])).not.toThrow(); expect(hasSeen(b.get(), 'plant:lutio')).toBe(true);
  });
  it('tanaman dan zombie terbuka mengikuti progres', () => {
    expect(unlockedPlants(freshProgress())).toEqual(['suryasprout', 'barabiji']);
    expect(knownZombies(freshProgress())).toEqual(['abdul']);
    const p = (n: number) => ({ v: 1 as const, levels: levelsDone(n) as never });
    expect(unlockedPlants(p(1))).toContain('pakuperisai'); expect(unlockedPlants(p(1))).not.toContain('embunmadu');
    expect(knownZombies(p(1))).toEqual(['abdul', 'udin']);
    expect(unlockedPlants(p(7))).toHaveLength(10); expect(knownZombies(p(7))).toHaveLength(12);
    expect(unlockedPlants(p(0))).toHaveLength(2);
  });
});

function mkApp(kv: KV | null = null) {
  const root = document.getElementById('app')!;
  const shell = buildShell(root, {}, kv);
  const calls: string[] = [];
  const ctx: AppCtx = { shell, go: (n) => calls.push(n), pick: (l) => calls.push(`pick:${l.id}`), play: (r) => calls.push(`play:${r.level.id}`) };
  return { shell, ctx, calls };
}

describe('C1 peta level', () => {
  it('level yang baru terbuka diberi pita dan animasi hanya sekali; komentar Wak We tampil', () => {
    const kv = new MemKV();
    const { ctx, shell } = mkApp(kv);
    let el = stagesScreen(ctx).el; document.body.append(el);
    const c1 = el.querySelector<HTMLElement>('[data-level="1-1"]')!;
    expect(c1.classList.contains('is-new')).toBe(true);
    expect(c1.querySelector('.stage-card__new')!.textContent).toBe('Baru');
    expect(c1.getAttribute('aria-label')).toContain('baru');
    expect(el.querySelectorAll('.is-new')).toHaveLength(1);
    expect(el.querySelector('.wakwe-say')!.textContent).toContain('1-1');
    // kunjungan kedua: tidak lagi "baru"
    document.body.innerHTML = '<div id="app"></div>';
    el = stagesScreen(ctx).el; document.body.append(el);
    expect(el.querySelectorAll('.is-new')).toHaveLength(0);
    // selesai 1-1 → 1-2 baru terbuka dan "baru" sekali; level terkunci/selesai tidak
    shell.progress.win('1-1', 0, 0, 100);
    document.body.innerHTML = '<div id="app"></div>';
    el = stagesScreen(ctx).el; document.body.append(el);
    expect([...el.querySelectorAll<HTMLElement>('.is-new')].map((n) => n.dataset.level)).toEqual(['1-2']);
    expect(el.querySelector('.wakwe-say')!.textContent).toContain('1-2');
    expect(JSON.parse(kv.getItem(PROGRESS_KEY)!).seen).toEqual(['level:1-1', 'level:1-2']);
  });
  it('potret Wak We di komentar peta bersifat dekoratif (alt kosong, aria-hidden); potret lain berbahasa Indonesia', () => {
    const { ctx } = mkApp();
    const el = stagesScreen(ctx).el; document.body.append(el);
    const img = el.querySelector('.wakwe-say img')!;
    expect(img.getAttribute('alt')).toBe(''); expect(img.getAttribute('aria-hidden')).toBe('true');
    expect(npcPortrait('nia', 'scared').alt).toBe('Nia (kaget)');
  });
});

describe('C2 pengenalan di layar pilih kartu', () => {
  const clickBtn = (name: string): void => (Array.from(document.querySelectorAll<HTMLButtonElement>('.dialog__actions button')).find((b) => b.textContent === name) as HTMLElement).click();

  it('Mulai di level pertama yang mengenalkan: dialog muncul; Lanjut sampai Mulai bermain menandai dilihat lalu bermain; tidak muncul lagi', () => {
    const { ctx, calls, shell } = mkApp();
    const lv = LEVELS[1]!;   // 1-2: PakuPerisai + Udin
    let el = cardsScreen(ctx, lv).el; document.body.append(el);
    el.querySelector<HTMLButtonElement>('.cards__start')!.click();
    expect(calls).toEqual([]);
    const dlg = document.querySelector('.overlay [role=dialog]')!;
    expect(dlg.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dlg.textContent).toContain('PakuPerisai'); expect(dlg.textContent).toContain('Kenalan 1 dari 2');
    clickBtn('Lanjut');
    expect(document.querySelector('.overlay [role=dialog]')!.textContent).toContain('Udin'); expect(document.querySelector('.overlay [role=dialog]')!.textContent).toContain('Kenalan 2 dari 2');
    clickBtn('Kembali'); expect(document.querySelector('.overlay [role=dialog]')!.textContent).toContain('PakuPerisai'); clickBtn('Lanjut');
    clickBtn('Mulai bermain');
    expect(calls).toEqual(['play:1-2']); expect(document.querySelector('.overlay [role=dialog]')).toBeNull();
    expect(shell.progress.hasSeen('plant:pakuperisai')).toBe(true); expect(shell.progress.hasSeen('zombie:udin')).toBe(true);
    document.body.innerHTML = '<div id="app"></div>';
    el = cardsScreen(ctx, lv).el; document.body.append(el);
    el.querySelector<HTMLButtonElement>('.cards__start')!.click();
    expect(calls).toEqual(['play:1-2', 'play:1-2']); expect(document.querySelector('.overlay [role=dialog]')).toBeNull();
  });
  it('Lewati menandai dilihat dan langsung bermain; Escape membatalkan tanpa menandai', () => {
    const { ctx, calls, shell } = mkApp();
    const lv = LEVELS[2]!;   // 1-3: EmbunMadu + Budi
    document.body.append(cardsScreen(ctx, lv).el);
    document.querySelector<HTMLButtonElement>('.cards__start')!.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('.overlay [role=dialog]')).toBeNull(); expect(calls).toEqual([]); expect(shell.progress.hasSeen('plant:embunmadu')).toBe(false);
    document.querySelector<HTMLButtonElement>('.cards__start')!.click();
    clickBtn('Lewati');
    expect(calls).toEqual(['play:1-3']); expect(shell.progress.hasSeen('plant:embunmadu')).toBe(true); expect(shell.progress.hasSeen('zombie:budi')).toBe(true);
  });
  it('level 1-1 dan bab 2 langsung bermain tanpa dialog; tombol dialog ≥ 2 dan berlabel', () => {
    const { ctx, calls } = mkApp();
    document.body.append(cardsScreen(ctx, LEVELS[0]!).el);
    document.querySelector<HTMLButtonElement>('.cards__start')!.click();
    expect(calls).toEqual(['play:1-1']);
    document.body.innerHTML = '<div id="app"></div>';
    document.body.append(cardsScreen(ctx, LEVELS[7]!).el);
    document.querySelector<HTMLButtonElement>('.cards__start')!.click();
    expect(calls).toEqual(['play:1-1', 'play:2-1']);
  });
  it('petunjuk kartu penuh muncul bila jumlah kartu mencapai batas', () => {
    const { ctx } = mkApp();
    const el = cardsScreen(ctx, LEVELS[1]!).el; document.body.append(el);   // 1-2: 3 tanaman, maksimal 3
    expect(el.querySelector('.cards__hint')!.textContent).toContain('Kartu penuh (3)');
  });
});

describe('C4 ensiklopedia sesuai progres', () => {
  const open = (levels: Record<string, { stars: number }>) => { document.body.innerHTML = '<div id="app"></div>'; return openEncyclopedia({ v: 1, levels: levels as never }, () => undefined).root; };
  const entries = (root: HTMLElement, kind: string) => [...root.querySelectorAll<HTMLElement>(`[data-entry^="${kind}:"]`)].map((n) => n.dataset.entry!.split(':')[1]);

  it('progres baru: hanya 2 tanaman, 1 zombie, 1 lingkungan; yang terkunci tidak disebut namanya', () => {
    const r = open({});
    expect(entries(r, 'plant')).toEqual(['suryasprout', 'barabiji']);
    expect(entries(r, 'zombie')).toEqual(['abdul']);
    expect(r.querySelector('#ency-plants')!.textContent).toBe('Tanaman (2 dari 10)');
    expect(r.querySelector('#ency-zombies')!.textContent).toBe('Zombie (1 dari 12)');
    expect(r.querySelector('#ency-env')!.textContent).toBe('Efek lingkungan (1 dari 7)');
    const t = r.textContent!;
    for (const secret of ['Lutio', "Luti'o", 'Bos Kampung', 'Pak RT', 'Arena Bos', 'PetirPandan', 'Tono']) expect(t, secret).not.toContain(secret);
    expect(t).toContain('Selesaikan level untuk membuka tanaman lainnya.');
    expect(t).toContain('Wak We');   // penghuni rumah selalu tampil
    expect(r.querySelector('[data-entry="zombie:abdul"]')!.textContent).toContain('HP 200');
  });
  it('bertambah mengikuti kemajuan; semua terbuka → 10 / 12 / 7 tanpa catatan "terkunci"', () => {
    const mid = open(levelsDone(3));
    // 1-1…1-3 selesai, 1-4 baru terbuka: kartu 1-4 sudah bisa dipilih, level setelahnya belum
    expect(entries(mid, 'plant')).toContain('embunmadu'); expect(entries(mid, 'plant')).toContain('kabutmelati'); expect(entries(mid, 'plant')).not.toContain('petirpandan');
    expect(entries(mid, 'zombie')).toEqual(['abdul', 'udin', 'budi', 'joko']);
    const all = open(levelsDone(14));
    expect(entries(all, 'plant')).toHaveLength(10); expect(entries(all, 'zombie')).toHaveLength(12);
    expect(all.querySelector('#ency-env')!.textContent).toBe('Efek lingkungan (7 dari 7)');
    expect(all.textContent).not.toContain('Selesaikan level untuk membuka');
    expect(all.querySelector('[data-entry="zombie:boskampung"]')!.textContent).toContain('1800');
  });
  it('dialog beraria benar: bagian berlabel judul dan gambar entri dekoratif', () => {
    const r = open(levelsDone(2));
    for (const s of r.querySelectorAll('section.ency__sec')) { const id = s.getAttribute('aria-labelledby')!; expect(r.querySelector(`#${id}`), id).not.toBeNull(); }
    for (const i of r.querySelectorAll('.ency__row img')) expect(i.getAttribute('alt')).toBe('');
  });
  it('zombieStats memakai angka data tempur', () => {
    expect(zombieStats('budi')).toBe('HP 200, gigitan 15 damage, perisai 250 HP (menahan tembakan lurus)');
    expect(zombieStats('abdul')).toBe('HP 200, gigitan 15 damage');
  });
});
