import { STAGES, type StageDef } from '../../game/data/stages';
import { ZOMBIE_BY_ID } from '../../game/data/zombies';
import { spriteDataUrl } from '../../game/art/sprites';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { openDialog } from '../ui/dialog';

export function briefing(stage: StageDef, onStart: () => void): void {
  const body = h('div', { style: 'display:grid;gap:12px' },
    h('p', {}, stage.env.summary),
    h('h3', {}, 'Efek lingkungan'),
    h('ul', { class: 'dialog-list' }, ...stage.env.effects.map((e) => h('li', {}, e))),
    h('h3', {}, 'Zombie yang akan terlihat'),
    h('div', { class: 'chips' }, ...stage.previewZombies.map((z) => {
      const d = ZOMBIE_BY_ID.get(z)!;
      return h('span', { class: 'chip' }, img(spriteDataUrl('zombie', z)), d.name);
    })),
    h('p', { class: 'settings__note' }, 'Mode pratinjau visual: efek di atas baru berlaku pada gameplay (Stage 03–06).'));
  openDialog({ title: `Lingkungan ${stage.number}: ${stage.name}`, body,
    actions: [{ label: 'Batal', kind: 'ghost' }, { label: 'Mulai pratinjau', kind: 'primary', autofocus: true, onClick: onStart }] });
}

export function stagesScreen(ctx: AppCtx): ScreenInstance {
  const back = button('← Menu', () => ctx.go('title'));
  const grid = h('div', { class: 'stage-grid' });
  for (const st of STAGES) {
    const p = st.env.palette;
    const art = h('div', { class: 'stage-card__art', style: `background:linear-gradient(${p.skyTop},${p.skyBottom} 55%,${p.grass} 55%,${p.soilA})` },
      h('span', { class: 'stage-card__no' }, String(st.number)),
      ...st.previewZombies.map((z) => img(spriteDataUrl('zombie', z))));
    const card = h('button', { type: 'button', class: 'stage-card', onClick: (() => briefing(st, () => ctx.play(st))) as EventListener, 'aria-label': `${st.name}. ${st.env.summary}` },
      art, h('div', { class: 'stage-card__body' }, h('h3', {}, st.name), h('p', {}, st.env.summary)));
    grid.append(card);
  }
  const el = h('section', { class: 'page', 'aria-labelledby': 'stages-h' },
    h('div', { class: 'page__head' }, back, h('h2', { id: 'stages-h' }, 'Pilih Lingkungan'), h('span', { class: 'badge' }, 'Pratinjau visual')),
    grid);
  return { el, focus: () => back.focus() };
}
