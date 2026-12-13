import { LEVELS } from '../../game/data/levels';
import { STAGES } from '../../game/data/stages';
import { survivalLevel, unlockedStageIds } from '../../game/data/survival';
import { spriteDataUrl } from '../../game/art/sprites';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { icon } from '../ui/icons';
import { paintEnvArt } from '../ui/envArt';
import { isLevelLocked, survivalBest, type Progress } from '../progress';

/** Teks rekor: "Rekor: gelombang 12 · 87 zombie" atau ajakan pertama kali. */
export const recordText = (p: Progress, stageId: string): string => {
  const r = survivalBest(p, stageId);
  return r ? `Rekor: gelombang ${r.waves} · ${r.kills} zombie` : 'Belum ada rekor';
};

/** Level kampanye pertama yang memakai lingkungan ini (untuk petunjuk cara membukanya). */
const unlockHint = (stageId: string): string => {
  const lv = LEVELS.find((l) => l.stageId === stageId);
  return lv && lv.number > 1 ? `Buka dengan menyelesaikan level ${LEVELS[LEVELS.indexOf(lv) - 1]!.id}.` : 'Terkunci.';
};

/** Pilih lingkungan Survival. Hanya lingkungan yang sudah dibuka di kampanye yang bisa dipilih. */
export function survivalScreen(ctx: AppCtx): ScreenInstance {
  const progress = ctx.shell.progress.get();
  const locked = isLevelLocked(progress);
  const open = new Set(unlockedStageIds(locked));
  const back = button('← Menu', () => ctx.go('title'));
  const grid = h('div', { class: 'stage-grid level-map survival-map', role: 'group', 'aria-label': 'Lingkungan Survival' });
  let first: HTMLElement | null = null;
  for (const st of STAGES) {
    const p = st.env.palette, ok = open.has(st.id);
    const art = h('div', { class: 'stage-card__art', style: `background:linear-gradient(${p.skyTop},${p.skyBottom} 55%,${p.grass} 55%,${p.soilA})` },
      h('span', { class: 'stage-card__no' }, `∞ ${st.number}`),
      ...(ok ? st.previewZombies.slice(0, 3).map((z) => img(spriteDataUrl('zombie', z))) : [h('span', { class: 'stage-card__lock', 'aria-hidden': 'true' }, icon('lock'))]));
    paintEnvArt(art, st.env.id);
    const rec = ok ? recordText(progress, st.id) : unlockHint(st.id);
    const body = h('div', { class: 'stage-card__body' }, h('h3', {}, st.name), h('p', { class: 'stage-card__env' }, ok ? st.env.summary : 'Belum dibuka'), h('p', { class: 'survival__rec' }, rec));
    const label = `Survival ${st.name}. ${ok ? rec : `Terkunci. ${unlockHint(st.id)}`}`;
    const card = h('button', { type: 'button', class: `stage-card stage-card--${ok ? 'open' : 'locked'}`, 'data-stage': st.id, 'data-status': ok ? 'open' : 'locked', 'aria-label': label,
      ...(ok ? {} : { 'aria-disabled': 'true', disabled: true }),
      onClick: (() => { if (ok) ctx.pick(survivalLevel(st.id, locked)); }) as EventListener }, art, body);
    if (ok && !first) first = card;
    grid.append(card);
  }
  const el = h('section', { class: 'page survival', 'aria-labelledby': 'survival-h' },
    h('div', { class: 'page__head' }, back, h('h2', { id: 'survival-h' }, 'Survival'), h('span', { class: 'badge' }, `${open.size} / ${STAGES.length} lingkungan`)),
    h('p', { class: 'settings__note survival__intro' }, 'Gelombang tanpa akhir yang makin sulit. Pilih lingkungan, bawa kartumu, dan bertahan selama mungkin. Gelombang besar datang tiap 5 gelombang.'),
    grid);
  return { el, focus: () => (first ?? back).focus() };
}
