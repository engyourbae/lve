import { CHAPTERS, LEVELS, stageOf, type LevelDef } from '../../game/data/levels';
import { ZOMBIE_BY_ID } from '../../game/data/zombies';
import { ZOMBIE_COMBAT_BY_ID } from '../../game/data/combat';
import { PLANT_BY_ID } from '../../game/data/plants';
import { spriteDataUrl } from '../../game/art/sprites';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { icon, starRow } from '../ui/icons';
import { paintEnvArt } from '../ui/envArt';
import { sceneDataUrl } from '../../game/art/scenes';
import { openDialog } from '../ui/dialog';
import { npcPortrait } from '../ui/npcView';
import { chapterStats, statusOf, totalStars, type Progress } from '../progress';
import { seenKey } from '../../game/data/tips';
import { wakweMapComment } from '../../game/data/wakwe';

/** Semua jenis zombie di jadwal level (urutan kemunculan pertama). */
function waveZombies(lv: LevelDef): string[] {
  return [...new Set(lv.waves.flatMap((w) => w.spawns.map((sp) => sp.zid as string)))];
}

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
    ...(level.chapter === 1 ? [h('h3', {}, level.newZombies.length ? 'Zombie baru' : 'Zombie'), chips(level.newZombies, 'zombie')] : [h('h3', {}, 'Zombie yang datang'), chips(waveZombies(level), 'zombie')]),
    h('p', { class: 'settings__note' }, `${level.waves.length} gelombang · ${level.waves.filter((w) => w.big).length > 1 ? 'gelombang besar di tengah dan di akhir' : 'gelombang besar di akhir'} · bawa maksimal ${level.maxCards} kartu.`));
  openDialog({ title: `Level ${level.id}: ${level.name}`, body,
    actions: [{ label: 'Batal', kind: 'ghost' }, { label: 'Pilih kartu', kind: 'primary', autofocus: true, onClick: onStart }] });
}

/** Zombie pratinjau di kartu: yang baru diperkenalkan; bab 2 (tanpa zombie baru) memakai zombie dari jadwalnya, yang paling tangguh dulu. */
function previewZombies(lv: LevelDef): readonly string[] {
  if (lv.newZombies.length) return lv.newZombies.slice(0, 3);
  const seen = new Set<string>(lv.waves.flatMap((w) => w.spawns.map((sp) => sp.zid)));
  return [...seen].sort((a, b) => (ZOMBIE_COMBAT_BY_ID.get(b as never)?.hp ?? 0) - (ZOMBIE_COMBAT_BY_ID.get(a as never)?.hp ?? 0)).slice(0, 3);
}

const lockHint = (lv: LevelDef): string => (lv.chapter === 2 && lv.number === 1 ? 'Selesaikan level 1-7 untuk membuka Bab 2.' : 'Selesaikan level sebelumnya.');


/** Peta level: dua bab (7 level each) dengan pemisah; status terkunci / terbuka / selesai + bintang. */
export function stagesScreen(ctx: AppCtx): ScreenInstance {
  const progress: Progress = ctx.shell.progress.get();
  const back = button('← Menu', () => ctx.go('title'));
  const chapters = h('div', { class: 'chapters' });
  let firstOpen: HTMLElement | null = null;
  /** Level yang baru terbuka (belum pernah tampil di peta): diberi pita "Baru" dan animasi pop (mati saat reduced motion). */
  const fresh: string[] = [];
  /** Level berikutnya yang layak dimainkan: yang terbuka pertama kali dan belum selesai (penanda "Lanjut", tanpa mengubah tata letak). */
  const nextId = LEVELS.find((l) => statusOf(progress, l.id) === 'open')?.id;
  for (const ch of CHAPTERS) {
    const cs = chapterStats(progress, ch.n);
    const grid = h('div', { class: 'stage-grid level-map', 'data-chapter': String(ch.n) });
    for (const lv of LEVELS.filter((l) => l.chapter === ch.n)) {
      const st = stageOf(lv), p = st.env.palette, status = statusOf(progress, lv.id), stars = progress.levels[lv.id]?.stars ?? 0;
      const art = h('div', { class: 'stage-card__art', style: `background:linear-gradient(${p.skyTop},${p.skyBottom} 55%,${p.grass} 55%,${p.soilA})` },
        h('span', { class: 'stage-card__no' }, lv.id),
        ...(status === 'locked' ? [h('span', { class: 'stage-card__lock', 'aria-hidden': 'true' }, icon('lock'))] : previewZombies(lv).map((z) => img(spriteDataUrl('zombie', z)))));
      paintEnvArt(art, st.env.id);
      const body = h('div', { class: 'stage-card__body' },
        h('h3', {}, lv.name),
        h('p', { class: 'stage-card__env' }, st.name),
        status === 'locked' ? h('p', {}, lockHint(lv)) : h('p', { class: 'stage-card__wakwe' }, `Wak We: “${lv.wakwe}”`),
        h('p', { class: `stars stars--${stars}`, role: 'img', 'aria-label': `${stars} dari 3 bintang` }, starRow(stars)));
      const isNew = status === 'open' && !ctx.shell.progress.hasSeen(seenKey.level(lv.id));
      if (isNew) { fresh.push(seenKey.level(lv.id)); art.append(h('span', { class: 'stage-card__new', 'aria-hidden': 'true' }, 'Baru')); }
      const isNext = lv.id === nextId;
      if (isNext && !isNew) art.append(h('span', { class: 'stage-card__next', 'aria-hidden': 'true' }, 'Lanjut'));
      const label = `Level ${lv.id} ${lv.name}, ${st.name}. ${status === 'locked' ? 'Terkunci' : status === 'done' ? `Selesai, ${stars} bintang` : isNew ? 'Terbuka, baru' : isNext ? 'Terbuka, level berikutnya' : 'Terbuka'}`;
      const card = h('button', { type: 'button', class: `stage-card stage-card--${status}${isNew ? ' is-new' : ''}${isNext ? ' is-next' : ''}`, 'data-level': lv.id, 'data-status': status, 'aria-label': label,
        ...(status === 'locked' ? { 'aria-disabled': 'true', disabled: true } : {}),
        onClick: (() => { if (status !== 'locked') briefing(lv, () => ctx.pick(lv)); }) as EventListener }, art, body);
      if (status === 'open' && !firstOpen) firstOpen = card;
      grid.append(card);
    }
    chapters.append(h('section', { class: `chapter chapter--${ch.n}`, 'aria-labelledby': `chapter-${ch.n}-h` },
      h('div', { class: 'chapter__head' },
        h('h3', { id: `chapter-${ch.n}-h` }, ch.name),
        h('span', { class: 'badge chapter__stars', 'aria-label': `${cs.stars} dari ${cs.max} bintang di bab ${ch.n}` }, `★ ${cs.stars} / ${cs.max}`),
        h('div', { class: 'chapter__meter meter', role: 'progressbar', 'aria-label': `Level selesai di bab ${ch.n}`, 'aria-valuemin': '0', 'aria-valuemax': String(cs.total), 'aria-valuenow': String(cs.done), 'aria-valuetext': `${cs.done} dari ${cs.total} level selesai` },
          h('i', { style: `--v:${(cs.done / cs.total) * 100}%` }), h('span', { class: 'chapter__meter-txt' }, `${cs.done}/${cs.total} selesai`)),
        h('p', { class: 'chapter__blurb' }, ch.blurb)),
      grid));
  }
  const portrait = npcPortrait('wakwe', 'calm'); portrait.alt = ''; portrait.setAttribute('aria-hidden', 'true');
  const say = h('div', { class: 'wakwe-say', 'aria-label': 'Komentar Wak We' }, portrait, h('p', {}, h('b', {}, 'Wak We: '), `“${wakweMapComment(progress.levels)}”`));
  const el = h('section', { class: 'page page--map', 'aria-labelledby': 'stages-h' },
    h('div', { class: 'page__head' }, back, h('h2', { id: 'stages-h' }, 'Peta Level'), h('span', { class: 'page__badges' }, h('span', { class: 'badge' }, `★ ${totalStars(progress)} / ${LEVELS.length * 3}`), h('span', { class: 'badge', 'aria-label': `${LEVELS.filter((l) => progress.levels[l.id]).length} dari ${LEVELS.length} level selesai` }, `✓ ${LEVELS.filter((l) => progress.levels[l.id]).length} / ${LEVELS.length}`))),
    say, chapters);
  const mapUrl = sceneDataUrl('belakang', 'map'); if (mapUrl) el.style.setProperty('--map-bg', `url("${mapUrl}")`);
  // Tandai sudah tampil agar animasi hanya berjalan sekali per level.
  if (fresh.length) ctx.shell.progress.see(fresh);
  return { el, focus: () => {
    const target = firstOpen ?? back;
    target.focus();
    // landscape pendek: peta menggulir horizontal, jadi bawa level terbuka ke tengah layar (tanpa animasi gulir bila reduced motion)
    const reduced = document.documentElement.dataset.reducedMotion === 'true';
    if (firstOpen && typeof firstOpen.scrollIntoView === 'function') firstOpen.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
  } };
}
