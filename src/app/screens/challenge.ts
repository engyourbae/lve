import { CHALLENGES, challengeLevel, ruleText, type ChallengeDef } from '../../game/data/challenges';
import { stageOf } from '../../game/data/levels';
import { ZOMBIE_BY_ID } from '../../game/data/zombies';
import { PLANT_BY_ID } from '../../game/data/plants';
import { spriteDataUrl } from '../../game/art/sprites';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { paintEnvArt } from '../ui/envArt';
import { openDialog } from '../ui/dialog';
import { npcPortrait } from '../ui/npcView';
import { challengeStars, challengeStatus, chapter1Done, type Progress } from '../progress';

const starText = (n: number): string => '★'.repeat(n) + '☆'.repeat(3 - n);

/** Jenis zombie yang muncul di jadwal tantangan (urutan kemunculan pertama), maks 3 untuk pratinjau kartu. */
const zombiesOf = (c: ChallengeDef): string[] => [...new Set(c.waves.flatMap((w) => w.spawns.map((s) => s.zid as string)))];

const lockHint = (p: Progress, c: ChallengeDef): string => {
  if (!chapter1Done(p)) return 'Selesaikan semua level Bab 1 untuk membuka Challenge.';
  return `Selesaikan tantangan ${c.number - 1} lebih dulu.`;
};

/** Briefing Wak We: target, aturan khusus, syarat bintang, kartu, zombie. */
export function challengeBriefing(c: ChallengeDef, onStart: () => void): void {
  const stage = stageOf(challengeLevel(c));
  const chips = (items: readonly string[], kind: 'plant' | 'zombie') => h('div', { class: 'chips' }, ...items.map((id) => {
    const name = kind === 'plant' ? PLANT_BY_ID.get(id as never)!.name : ZOMBIE_BY_ID.get(id as never)!.name;
    return h('span', { class: 'chip' }, img(spriteDataUrl(kind, id)), name);
  }));
  const body = h('div', { style: 'display:grid;gap:12px' },
    h('p', {}, h('b', {}, 'Target: '), c.goal),
    h('div', { class: 'sayer' }, npcPortrait('wakwe', 'calm'), h('p', {}, h('b', {}, 'Wak We: '), `“${c.wakwe}”`)),
    h('h3', {}, 'Aturan khusus'),
    h('ul', { class: 'dialog-list' }, ...c.rules.map((r) => h('li', {}, r))),
    h('h3', {}, 'Bintang'),
    h('ul', { class: 'dialog-list' }, h('li', {}, '★ Menang: semua gelombang ditahan'), h('li', {}, `★★ ${ruleText(c.two)}`), h('li', {}, `★★★ ${ruleText(c.three)}`)),
    ...(c.cards.fixed ? [h('h3', {}, 'Kartu'), chips(c.cards.list, 'plant')] : []),
    h('h3', {}, 'Zombie yang datang'), chips(zombiesOf(c), 'zombie'),
    h('p', { class: 'settings__note' }, `${stage.name} · ${c.waves.length} gelombang · ${c.cards.fixed ? 'kartu ditentukan' : `bawa maksimal ${c.cards.max} kartu`}.`));
  openDialog({ title: `Tantangan ${c.number}: ${c.name}`, body,
    actions: [{ label: 'Batal', kind: 'ghost' }, { label: c.cards.fixed ? 'Lihat kartu' : 'Pilih kartu', kind: 'primary', autofocus: true, onClick: onStart }] });
}

/** Layar pilih tantangan. Terbuka bertahap setelah Bab 1 selesai; kartu ≥ 48px dan berlabel aria. */
export function challengeScreen(ctx: AppCtx): ScreenInstance {
  const progress = ctx.shell.progress.get();
  const back = button('← Menu', () => ctx.go('title'));
  const grid = h('div', { class: 'stage-grid level-map challenge-map', role: 'group', 'aria-label': 'Daftar tantangan' });
  let first: HTMLElement | null = null;
  for (const c of CHALLENGES) {
    const lv = challengeLevel(c), st = stageOf(lv), p = st.env.palette, status = challengeStatus(progress, c.id);
    const stars = progress.challenges?.[c.id]?.stars ?? 0;
    const art = h('div', { class: 'stage-card__art', style: `background:linear-gradient(${p.skyTop},${p.skyBottom} 55%,${p.grass} 55%,${p.soilA})` },
      h('span', { class: 'stage-card__no' }, `T${c.number}`),
      ...(status === 'locked' ? [h('span', { class: 'stage-card__lock', 'aria-hidden': 'true' }, '🔒')] : zombiesOf(c).slice(0, 3).map((z) => img(spriteDataUrl('zombie', z)))));
    paintEnvArt(art, st.env.id);
    const body = h('div', { class: 'stage-card__body' },
      h('h3', {}, c.name),
      h('p', { class: 'stage-card__env' }, status === 'locked' ? 'Belum dibuka' : st.name),
      h('p', { class: 'challenge__goal' }, status === 'locked' ? lockHint(progress, c) : c.rules[0]!),
      h('p', { class: `stars stars--${stars}`, role: 'img', 'aria-label': `${stars} dari 3 bintang` }, starText(stars)));
    const label = `Tantangan ${c.number} ${c.name}, ${st.name}. ${status === 'locked' ? `Terkunci. ${lockHint(progress, c)}` : status === 'done' ? `Selesai, ${stars} bintang` : 'Terbuka'}`;
    const card = h('button', { type: 'button', class: `stage-card stage-card--${status}`, 'data-challenge': c.id, 'data-status': status, 'aria-label': label,
      ...(status === 'locked' ? { 'aria-disabled': 'true', disabled: true } : {}),
      onClick: (() => { if (status !== 'locked') challengeBriefing(c, () => ctx.pick(lv)); }) as EventListener }, art, body);
    if (status === 'open' && !first) first = card;
    if (status === 'done' && !first) first = card;
    grid.append(card);
  }
  const total = CHALLENGES.length * 3;
  const el = h('section', { class: 'page challenge', 'aria-labelledby': 'challenge-h' },
    h('div', { class: 'page__head' }, back, h('h2', { id: 'challenge-h' }, 'Challenge'), h('span', { class: 'badge' }, `★ ${challengeStars(progress)} / ${total}`)),
    h('p', { class: 'settings__note survival__intro' }, chapter1Done(progress)
      ? 'Level pendek dengan aturan khusus. Selesaikan satu untuk membuka berikutnya, dan raih tiga bintang dengan syarat tiap tantangan.'
      : 'Selesaikan semua level Bab 1 untuk membuka Challenge. Satu per satu, makin aneh aturannya.'),
    grid);
  return { el, focus: () => (first ?? back).focus() };
}
