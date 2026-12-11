import { APP_INFO } from '../../game/data/config';
import { spriteDataUrl } from '../../game/art/sprites';
import { asset } from '../shell';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { openEncyclopedia } from '../ui/encyclopedia';
import { LEVELS } from '../../game/data/levels';
import { freshProgress, totalStars, type Progress } from '../progress';
import { openDialog } from '../ui/dialog';

export function playerPanel(progress: Progress = freshProgress()): void {
  const dl = h('dl', { class: 'stat-grid' });
  const done = LEVELS.filter((l) => progress.levels[l.id]);
  const frontier = LEVELS[Math.min(done.length, LEVELS.length - 1)]!;
  for (const [k, v] of [['Level selesai', `${done.length} dari ${LEVELS.length}`], ['Bintang', `${totalStars(progress)} dari ${LEVELS.length * 3}`], ['Tanaman terbuka', `${frontier.available.length} dari 10`]] as const) dl.append(h('dt', {}, k), h('dd', {}, v));
  openDialog({
    title: 'Pemain Lokal',
    body: h('div', { class: 'dialog__body', style: 'padding:0' },
      h('div', { class: 'step-art' }, img(spriteDataUrl('plant', 'lutio'), "Luti'o")),
      h('p', {}, 'Tanpa akun dan tanpa profil. Progres hanya akan disimpan di perangkat ini.'),
      dl,
      h('p', { class: 'settings__note' }, 'Progres tersimpan otomatis di browser ini. Jika penyimpanan browser dimatikan, progres hilang saat halaman ditutup.')),
    actions: [{ label: 'Tutup', kind: 'primary', autofocus: true }]
  });
}

export function titleScreen(ctx: AppCtx): ScreenInstance {
  const menuItem = (label: string, onClick: () => void, o: { primary?: boolean; soon?: string } = {}) => {
    const b = button(label, o.soon ? () => undefined : onClick, o.primary ? 'btn--primary' : '', o.soon ? { 'aria-disabled': 'true', disabled: true } : {});
    if (o.soon) b.append(h('span', { class: 'badge' }, o.soon));
    return b;
  };
  const first = menuItem('Main · Adventure', () => ctx.go('stages'), { primary: true });
  const menu = h('nav', { class: 'menu', 'aria-label': 'Menu utama' },
    first,
    menuItem('Survival', () => undefined, { soon: 'Segera' }),
    menuItem('Challenge', () => undefined, { soon: 'Segera' }),
    menuItem('Ensiklopedia', () => { openEncyclopedia(() => undefined); }),
    menuItem('Pemain Lokal', () => playerPanel(ctx.shell.progress.get())),
    menuItem('Pengaturan', () => ctx.shell.settings.open()),
    menuItem('Kredit', () => ctx.go('credits')));

  const cast = h('div', { class: 'title__cast', 'aria-hidden': 'true' },
    img(spriteDataUrl('plant', 'suryasprout')), img(spriteDataUrl('plant', 'barabiji')),
    img(spriteDataUrl('plant', 'lutio'), '', 'hero'),
    img(spriteDataUrl('plant', 'pakuperisai')), img(spriteDataUrl('zombie', 'abdul')));

  const art = h('div', { class: 'title__art', 'aria-hidden': 'true' },
    h('div', { class: 'cloud cloud--1' }), h('div', { class: 'cloud cloud--2' }), cast);

  const panel = h('div', { class: 'title__panel' },
    h('div', { class: 'title__logo' }, h('h1', {}, APP_INFO.shortName), h('p', {}, APP_INFO.tagline)),
    menu,
    h('div', { class: 'title__foot' },
      h('span', { class: 'brand-plate' }, img(asset('branding/engyourbae-logo-original.png'), APP_INFO.developer)),
      h('span', {}, APP_INFO.copyright)));

  return { el: h('section', { class: 'title', 'aria-label': 'Layar judul' }, art, panel), focus: () => first.focus() };
}
