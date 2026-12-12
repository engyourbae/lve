import { h, img } from './dom';
import { openDialog, type DialogHandle } from './dialog';
import { PLANTS, PLANT_BY_ID } from '../../game/data/plants';
import { ZOMBIES, ZOMBIE_BY_ID } from '../../game/data/zombies';
import { PLANT_COUNTER, plantStats, zombieStats } from '../../game/data/plantInfo';
import { STAGES } from '../../game/data/stages';
import { unlockedStageIds } from '../../game/data/survival';
import { spriteDataUrl } from '../../game/art/sprites';
import { castList } from './npcView';
import { isLevelLocked, knownZombies, unlockedPlants, type Progress } from '../progress';

/** Satu bagian ensiklopedia: judul dengan hitungan "X dari Y" dan catatan bila masih ada yang terkunci. */
function section(id: string, title: string, shown: number, total: number, hint: string, ...rows: HTMLElement[]): HTMLElement {
  return h('section', { class: 'ency__sec', 'aria-labelledby': id },
    h('div', { class: 'ency__head' },
      h('h3', { id }, `${title} (${shown} dari ${total})`),
      ...(shown < total ? [h('p', { class: 'settings__note' }, hint)] : [])),
    ...rows);
}

const entry = (kind: 'plant' | 'zombie', id: string, name: string, ...lines: string[]): HTMLElement =>
  h('div', { class: 'ency__row', 'data-entry': `${kind}:${id}` },
    img(spriteDataUrl(kind, id), ''),
    h('div', {}, h('b', {}, name), ...lines.map((t) => h('p', {}, t))));

/**
 * Ensiklopedia: hanya tanaman, zombie, dan lingkungan yang sudah dibuka di progres.
 * Yang belum dibuka tidak ditampilkan (hanya jumlahnya), supaya tidak membocorkan isi level berikutnya.
 */
export function openEncyclopedia(progress: Progress, onClose: () => void): DialogHandle {
  const plants = unlockedPlants(progress);
  const zombies = knownZombies(progress);
  const stageOpen = new Set(unlockedStageIds(isLevelLocked(progress)));
  const envs = STAGES.filter((s) => stageOpen.has(s.id)).map((s) => s.env);
  const body = h('div', { class: 'ency' },
    section('ency-plants', 'Tanaman', plants.length, PLANTS.length, 'Selesaikan level untuk membuka tanaman lainnya.',
      ...plants.map((id) => { const p = PLANT_BY_ID.get(id)!; return entry('plant', id, p.name, `${p.role}. ${p.provisionalCost} Sun, cooldown ${p.provisionalCooldown} dtk.`, plantStats(id), `Kelemahan: ${PLANT_COUNTER[id]}`); })),
    section('ency-zombies', 'Zombie', zombies.length, ZOMBIES.length, 'Zombie baru tercatat saat levelnya terbuka.',
      ...zombies.map((id) => { const z = ZOMBIE_BY_ID.get(id)!; return entry('zombie', id, `${z.name} · ${z.archetype}`, z.description, zombieStats(id), `Kelemahan: ${z.weakness}`); })),
    section('ency-env', 'Efek lingkungan', envs.length, STAGES.length, 'Lingkungan lain terbuka seiring kemajuan kampanye.',
      ...envs.map((e) => h('div', { class: 'ency__env' }, h('b', {}, e.name), h('ul', { class: 'dialog-list' }, ...e.effects.map((t) => h('li', {}, t)))))),
    h('section', { class: 'ency__sec', 'aria-labelledby': 'ency-cast' },
      h('h3', { id: 'ency-cast' }, 'Penghuni Rumah Wak We'),
      h('p', { class: 'settings__note' }, 'Hanya dekorasi; tidak memengaruhi permainan.'),
      castList()));
  return openDialog({ title: 'Ensiklopedia', variant: 'ency', body, onClose, actions: [{ label: 'Tutup', kind: 'primary', autofocus: true }] });
}
