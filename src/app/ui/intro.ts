import { h, img } from './dom';
import { openDialog, type DialogHandle } from './dialog';
import { PLANT_BY_ID, type PlantId } from '../../game/data/plants';
import { ZOMBIE_BY_ID, type ZombieId } from '../../game/data/zombies';
import { spriteDataUrl } from '../../game/art/sprites';
import type { IntroItem } from '../../game/data/tips';

/**
 * Pengenalan singkat tanaman/zombie baru, satu kartu per langkah.
 * Dipakai di layar pilih kartu (sebelum papan ada), jadi tidak pernah menutupi papan permainan.
 * `onDone` dipanggil bila pemain menyelesaikan ATAU melewati; Escape/klik luar membatalkan (tanpa onDone).
 */
export function openIntro(items: readonly IntroItem[], onDone: () => void): DialogHandle {
  let i = 0;
  const art = h('div', { class: 'step-art' });
  const name = h('h3', { class: 'intro__name' });
  const role = h('p', { class: 'intro__role' });
  const tip = h('p', { class: 'intro__tip' });
  const count = h('p', { class: 'settings__note', role: 'status', 'aria-live': 'polite' });
  const body = h('div', { class: 'intro', 'data-intro': '' }, art, h('div', { class: 'intro__text' }, name, role, tip, count));
  const next = (): HTMLElement => dlg.root.querySelector<HTMLElement>('[data-next]')!;
  const render = (): void => {
    const it = items[i]!;
    const def = it.kind === 'plant' ? PLANT_BY_ID.get(it.id as PlantId)! : ZOMBIE_BY_ID.get(it.id as ZombieId)!;
    art.replaceChildren(img(spriteDataUrl(it.kind, it.id), ''));
    name.textContent = `${it.kind === 'plant' ? 'Tanaman baru' : 'Zombie baru'}: ${def.name}`;
    role.textContent = 'role' in def ? def.role : def.archetype;
    tip.textContent = it.tip;
    count.textContent = `Kenalan ${i + 1} dari ${items.length}`;
    if (dlg_ready) next().textContent = i === items.length - 1 ? 'Mulai bermain' : 'Lanjut';
  };
  const finish = (): void => { dlg.close(); onDone(); };
  let dlg_ready = false;
  const dlg: DialogHandle = openDialog({
    title: 'Kenalan Dulu', variant: 'intro', body,
    actions: [
      { label: 'Lewati', kind: 'ghost', keepOpen: true, onClick: finish },
      { label: 'Kembali', keepOpen: true, onClick: () => { i = Math.max(0, i - 1); render(); } },
      { label: items.length > 1 ? 'Lanjut' : 'Mulai bermain', kind: 'primary', keepOpen: true, autofocus: true, onClick: () => { if (i >= items.length - 1) finish(); else { i++; render(); } } }
    ]
  });
  dlg.root.querySelector('.dialog__actions .btn--primary')?.setAttribute('data-next', '');
  dlg_ready = true;
  render();
  return dlg;
}
