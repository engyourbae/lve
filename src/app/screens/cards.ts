import { defaultLoadout, mapFor, stageOf, type LevelDef } from '../../game/data/levels';
import { survivalMap } from '../../game/data/survival';
import { PLANT_BY_ID, type PlantId } from '../../game/data/plants';
import { tagFactor } from '../../game/data/envEffects';
import { plantCost } from '../../game/data/combat';
import { spriteDataUrl } from '../../game/art/sprites';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { icon } from '../ui/icons';
import { openIntro } from '../ui/intro';
import { introItems } from '../../game/data/tips';

/** Layar pilih kartu sebelum level mulai. Target sentuh ≥ 56px; muat di landscape pendek (844×350). */
export function cardsScreen(ctx: AppCtx, level: LevelDef): ScreenInstance {
  const stage = stageOf(level);
  const picked = new Set<PlantId>(defaultLoadout(level));
  const survival = level.mode === 'survival';
  const challenge = level.mode === 'challenge';
  const fixed = !!level.fixedCards;
  const back = button(survival ? '← Survival' : challenge ? '← Challenge' : '← Peta', () => ctx.go(survival ? 'survival' : challenge ? 'challenge' : 'stages'));
  const counter = h('span', { class: 'badge', role: 'status', 'aria-live': 'polite' });
  const hint = h('p', { class: 'settings__note cards__hint', role: 'status' });
  const begin = (): void => ctx.play({ level, stage, map: survival ? survivalMap(level, [...picked]) : mapFor(level, [...picked]) });
  // Tanaman/zombie baru dikenalkan sekali, di layar ini (papan belum ada), lalu tidak muncul lagi.
  const start = button('Mulai', () => {
    const items = introItems(level, (k) => ctx.shell.progress.hasSeen(k));
    if (!items.length) { begin(); return; }
    openIntro(items, () => { ctx.shell.progress.see(items.map((it) => it.key)); begin(); });
  }, 'btn--primary cards__start');
  const grid = h('div', { class: 'cards-grid', role: 'group', 'aria-label': 'Kartu tanaman' });
  const buttons = new Map<PlantId, HTMLButtonElement>();

  const sync = (): void => {
    counter.textContent = `Kartu ${picked.size} / ${level.maxCards}`;
    for (const [id, b] of buttons) {
      const on = picked.has(id);
      b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-picked', on);
      const full = fixed || (!on && picked.size >= level.maxCards);
      b.classList.toggle('is-full', full); b.setAttribute('aria-disabled', String(full));
    }
    const needSun = !picked.has('suryasprout');
    hint.textContent = fixed ? 'Kartu untuk tantangan ini sudah ditentukan.' : picked.size === 0 ? 'Pilih minimal satu kartu.' : picked.size >= level.maxCards ? `Kartu penuh (${level.maxCards}). Ketuk kartu terpilih untuk melepasnya.` : needSun ? 'Tanpa SuryaSprout, Sun hanya dari langit dan awal level.' : 'Ketuk kartu untuk memilih atau melepas.';
    (start as HTMLButtonElement).disabled = picked.size === 0;
  };

  for (const id of level.available) {
    const d = PLANT_BY_ID.get(id)!;
    const cost = Math.max(1, Math.round(plantCost(id) * tagFactor(stage.env.fx, id, 'cost')));
    const b = h('button', { type: 'button', class: 'pick', 'data-plant': id, 'aria-pressed': 'false',
      'aria-label': `${d.name}, ${cost} Sun. ${d.role}`,
      onClick: (() => {
        if (fixed) return;
        if (picked.has(id)) picked.delete(id);
        else if (picked.size < level.maxCards) picked.add(id);
        sync();
      }) as EventListener },
      img(spriteDataUrl('plant', id)), h('span', { class: 'pick__name' }, d.name), h('span', { class: 'pick__cost' }, icon('sun'), String(cost)), icon('check', 'pick__check')) as HTMLButtonElement;
    buttons.set(id, b); grid.append(b);
  }
  sync();

  const el = h('section', { class: 'page cards', 'aria-labelledby': 'cards-h' },
    h('div', { class: 'page__head' }, back, h('h2', { id: 'cards-h' }, survival || challenge ? `Pilih Kartu · ${level.name}` : `Pilih Kartu · ${level.id} ${level.name}`), counter),
    grid,
    h('div', { class: 'cards__foot' }, hint, start));
  return { el, focus: () => start.focus() };
}
