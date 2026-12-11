import { LEVELS, stageOf, type LevelDef } from '../../game/data/levels';
import { ZOMBIE_BY_ID } from '../../game/data/zombies';
import { PLANT_BY_ID } from '../../game/data/plants';
import { spriteDataUrl } from '../../game/art/sprites';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { openDialog } from '../ui/dialog';
import { npcPortrait } from '../ui/npcView';
import { statusOf, totalStars, type Progress } from '../progress';

export function briefing(level: LevelDef, onStart: () => void): void {
  const stage = stageOf(level);
  const chips = (items: readonly string[], kind: 'plant' | 'zombie') => h('div', { class: 'chips' }, ...items.map((id) => {
    const name = kind === 'plant' ? PLANT_BY_ID.get(id as never)!.name : ZOMBIE_BY_ID.get(id as never)!.name;
    return h('span', { class: 'chip' }, img(spriteDataUrl(kind, id)), name);
  }));
  const body = h('div', { style: 'display:grid;gap:12px' },
    h('p', {}, stage.env.summary),
    h('div', { class: 'sayer' }, npcPortrait('wakwe', 'calm'), h('p', {}, h('b', {}, 'Wak We: '), `“${level.wakwe}”`)),
    h('h3', {}, 'Efek lingkungan'),
    h('ul', { class: 'dialog-list' }, ...stage.env.effects.map((e) => h('li', {}, e))),
    ...(level.newPlants.length && level.number > 1 ? [h('h3', {}, 'Tanaman baru'), chips(level.newPlants, 'plant')] : []),
    h('h3', {}, level.newZombies.length ? 'Zombie baru' : 'Zombie'), chips(level.newZombies, 'zombie'),
    h('p', { class: 'settings__note' }, `${level.waves.length} gelombang · gelombang besar di akhir · bawa maksimal ${level.maxCards} kartu.`));
  openDialog({ title: `Level ${level.id}: ${level.name}`, body,
    actions: [{ label: 'Batal', kind: 'ghost' }, { label: 'Pilih kartu', kind: 'primary', autofocus: true, onClick: onStart }] });
}

const starText = (n: number): string => '★'.repeat(n) + '☆'.repeat(3 - n);

/** Peta level: 7 level dengan status terkunci / terbuka / selesai + bintang. */
export function stagesScreen(ctx: AppCtx): ScreenInstance {
  const progress: Progress = ctx.shell.progress.get();
  const back = button('← Menu', () => ctx.go('title'));
  const grid = h('div', { class: 'stage-grid level-map' });
  let firstOpen: HTMLElement | null = null;
  for (const lv of LEVELS) {
    const st = stageOf(lv), p = st.env.palette, status = statusOf(progress, lv.id), stars = progress.levels[lv.id]?.stars ?? 0;
    const art = h('div', { class: 'stage-card__art', style: `background:linear-gradient(${p.skyTop},${p.skyBottom} 55%,${p.grass} 55%,${p.soilA})` },
      h('span', { class: 'stage-card__no' }, lv.id),
      ...(status === 'locked' ? [h('span', { class: 'stage-card__lock', 'aria-hidden': 'true' }, '🔒')] : lv.newZombies.slice(0, 3).map((z) => img(spriteDataUrl('zombie', z)))));
    const body = h('div', { class: 'stage-card__body' },
      h('h3', {}, lv.name),
      h('p', { class: 'stage-card__env' }, st.name),
      status === 'locked' ? h('p', {}, 'Selesaikan level sebelumnya.') : h('p', { class: 'stage-card__wakwe' }, `Wak We: “${lv.wakwe}”`),
      h('p', { class: `stars stars--${stars}`, role: 'img', 'aria-label': `${stars} dari 3 bintang` }, starText(stars)));
    const label = `Level ${lv.id} ${lv.name}, ${st.name}. ${status === 'locked' ? 'Terkunci' : status === 'done' ? `Selesai, ${stars} bintang` : 'Terbuka'}`;
    const card = h('button', { type: 'button', class: `stage-card stage-card--${status}`, 'data-level': lv.id, 'data-status': status, 'aria-label': label,
      ...(status === 'locked' ? { 'aria-disabled': 'true', disabled: true } : {}),
      onClick: (() => { if (status !== 'locked') briefing(lv, () => ctx.pick(lv)); }) as EventListener }, art, body);
    if (status === 'open' && !firstOpen) firstOpen = card;
    grid.append(card);
  }
  const el = h('section', { class: 'page', 'aria-labelledby': 'stages-h' },
    h('div', { class: 'page__head' }, back, h('h2', { id: 'stages-h' }, 'Peta Level'), h('span', { class: 'badge' }, `★ ${totalStars(progress)} / ${LEVELS.length * 3}`)),
    grid);
  return { el, focus: () => (firstOpen ?? back).focus() };
}
