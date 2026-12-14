import { button, h, img } from './dom';
import { icon } from './icons';
import { openDialog, type DialogHandle } from './dialog';
import { PLANTS, PLANT_BY_ID, type PlantId } from '../../game/data/plants';
import { plantCooldown, plantCost, ZOMBIE_COMBAT_BY_ID } from '../../game/data/combat';
import { ZOMBIES, ZOMBIE_BY_ID, type ZombieId } from '../../game/data/zombies';
import { PLANT_COUNTER, plantStats, zombieStats } from '../../game/data/plantInfo';
import { STAGES } from '../../game/data/stages';
import { unlockedStageIds } from '../../game/data/survival';
import { spriteDataUrl } from '../../game/art/sprites';
import { castList } from './npcView';
import { isLevelLocked, knownZombies, unlockedPlants, type Progress } from '../progress';

export type EncyFilter = 'all' | 'plant' | 'zombie' | 'env';
export type EncySort = 'default' | 'name' | 'power';
const FILTERS: readonly { id: EncyFilter; label: string }[] = [{ id: 'all', label: 'Semua' }, { id: 'plant', label: 'Tanaman' }, { id: 'zombie', label: 'Zombie' }, { id: 'env', label: 'Lingkungan' }];
const SORTS: readonly { id: EncySort; label: string; hint: string }[] = [
  { id: 'default', label: 'Bawaan', hint: 'urutan pembukaan' },
  { id: 'name', label: 'A–Z', hint: 'nama A sampai Z' },
  { id: 'power', label: 'Biaya · HP', hint: 'biaya tanaman dan HP zombie, dari kecil ke besar' }
];

/** Satu bagian ensiklopedia: judul dengan hitungan "X dari Y", catatan + petak gembok bila masih ada yang terkunci (tanpa nama/rupa/angka). */
function section(id: string, title: string, shown: number, total: number, hint: string, ...rows: HTMLElement[]): HTMLElement {
  const locked = total - shown;
  return h('section', { class: 'ency__sec', 'aria-labelledby': id },
    h('div', { class: 'ency__head' },
      h('h3', { id }, `${title} (${shown} dari ${total})`),
      ...(locked > 0 ? [h('p', { class: 'settings__note' }, hint), h('span', { class: 'ency__locks', 'aria-hidden': 'true' }, ...Array.from({ length: Math.min(locked, 12) }, () => h('i', {}, icon('lock'))))] : [])),
    h('div', { class: 'ency__list' }, ...rows));
}

const entry = (kind: 'plant' | 'zombie', id: string, name: string, tag: string, ...lines: string[]): HTMLElement =>
  h('div', { class: 'ency__row', 'data-entry': `${kind}:${id}` },
    img(spriteDataUrl(kind, id), ''),
    h('div', { class: 'ency__txt' }, h('b', {}, name), h('span', { class: 'ency__tag' }, tag), ...lines.map((t) => h('p', {}, t))));

/** Urutan entri: bawaan (urutan data/pembukaan), nama A–Z, atau angka (biaya tanaman / HP zombie, naik). Murni, dipakai tes. */
export function sortIds<T extends string>(ids: readonly T[], sort: EncySort, name: (id: T) => string, power: (id: T) => number): T[] {
  const out = [...ids];
  if (sort === 'name') out.sort((a, b) => name(a).localeCompare(name(b), 'id'));
  else if (sort === 'power') out.sort((a, b) => power(a) - power(b) || name(a).localeCompare(name(b), 'id'));
  return out;
}

/**
 * Ensiklopedia: hanya tanaman, zombie, dan lingkungan yang sudah dibuka di progres.
 * Yang belum dibuka tidak ditampilkan (hanya jumlahnya dan petak gembok), supaya tidak membocorkan isi level berikutnya.
 * R6: saring (Semua/Tanaman/Zombie/Lingkungan) dan urutkan (Bawaan/A–Z/Biaya·HP); angka diambil dari data yang sama dengan simulasi.
 */
export function openEncyclopedia(progress: Progress, onClose: () => void): DialogHandle {
  const plants = unlockedPlants(progress);
  const zombies = knownZombies(progress);
  const stageOpen = new Set(unlockedStageIds(isLevelLocked(progress)));
  const envs = STAGES.filter((s) => stageOpen.has(s.id)).map((s) => s.env);
  let filter: EncyFilter = 'all', sort: EncySort = 'default';
  const content = h('div', { class: 'ency__content' });
  const filterBtns = new Map<EncyFilter, HTMLElement>(), sortBtns = new Map<EncySort, HTMLElement>();
  const chip = (label: string, pressed: boolean, onClick: () => void, aria: string): HTMLElement => button(label, onClick, 'btn--chip', { 'aria-pressed': String(pressed), 'aria-label': aria });
  const group = (label: string, ...kids: HTMLElement[]): HTMLElement => h('div', { class: 'ency__group', role: 'group', 'aria-label': label }, h('span', { class: 'ency__glabel', 'aria-hidden': 'true' }, label), ...kids);
  for (const f of FILTERS) filterBtns.set(f.id, chip(f.label, f.id === filter, () => { filter = f.id; render(); }, `Tampilkan ${f.label.toLowerCase()}`));
  for (const o of SORTS) sortBtns.set(o.id, chip(o.label, o.id === sort, () => { sort = o.id; render(); }, `Urutkan: ${o.hint}`));
  const sortGroup = group('Urutkan', ...sortBtns.values());
  const toolbar = h('div', { class: 'ency__bar' }, group('Tampilkan', ...filterBtns.values()), sortGroup);

  function render(): void {
    for (const [id, b] of filterBtns) b.setAttribute('aria-pressed', String(id === filter));
    for (const [id, b] of sortBtns) b.setAttribute('aria-pressed', String(id === sort));
    sortGroup.hidden = filter === 'env';
    const pName = (id: PlantId) => PLANT_BY_ID.get(id)!.name, zName = (id: ZombieId) => ZOMBIE_BY_ID.get(id)!.name;
    const pl = sortIds(plants, sort, pName, (id) => plantCost(id));
    const zo = sortIds(zombies, sort, zName, (id) => ZOMBIE_COMBAT_BY_ID.get(id)!.hp);
    const secs: HTMLElement[] = [];
    if (filter === 'all' || filter === 'plant') secs.push(section('ency-plants', 'Tanaman', plants.length, PLANTS.length, 'Selesaikan level untuk membuka tanaman lainnya.',
      ...pl.map((id) => { const p = PLANT_BY_ID.get(id)!; return entry('plant', id, p.name, p.category, `${p.role}. ${plantCost(id)} Sun, cooldown ${plantCooldown(id)} dtk.`, plantStats(id), `Kelemahan: ${PLANT_COUNTER[id]}`); })));
    if (filter === 'all' || filter === 'zombie') secs.push(section('ency-zombies', 'Zombie', zombies.length, ZOMBIES.length, 'Zombie baru tercatat saat levelnya terbuka.',
      ...zo.map((id) => { const z = ZOMBIE_BY_ID.get(id)!; return entry('zombie', id, z.name, z.archetype, z.description, zombieStats(id), `Kelemahan: ${z.weakness}`); })));
    if (filter === 'all' || filter === 'env') {
      secs.push(section('ency-env', 'Efek lingkungan', envs.length, STAGES.length, 'Lingkungan lain terbuka seiring kemajuan kampanye.',
        ...envs.map((e) => h('div', { class: 'ency__env' }, h('b', {}, e.name), h('ul', { class: 'dialog-list' }, ...e.effects.map((t) => h('li', {}, t)))))));
      secs.push(h('section', { class: 'ency__sec', 'aria-labelledby': 'ency-cast' },
        h('h3', { id: 'ency-cast' }, 'Penghuni Rumah Wak We'),
        h('p', { class: 'settings__note' }, 'Hanya dekorasi; tidak memengaruhi permainan.'),
        castList()));
    }
    content.replaceChildren(...secs);
  }
  render();
  const body = h('div', { class: 'ency' }, toolbar, content);
  return openDialog({ title: 'Ensiklopedia', variant: 'ency', body, onClose, actions: [{ label: 'Tutup', kind: 'primary', autofocus: true }] });
}
