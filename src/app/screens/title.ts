import { APP_INFO } from '../../game/data/config';
import { spriteDataUrl } from '../../game/art/sprites';
import { asset } from '../shell';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { openEncyclopedia } from '../ui/encyclopedia';
import { LEVELS } from '../../game/data/levels';
import { freshProgress, totalStars, unlockedPlants, type Progress } from '../progress';
import { STAGES } from '../../game/data/stages';
import { openDialog } from '../ui/dialog';
import { titleLogo } from '../ui/titleLogo';
import { paintEnvArt } from '../ui/envArt';

export function playerPanel(progress: Progress = freshProgress()): void {
  const dl = h('dl', { class: 'stat-grid' });
  const done = LEVELS.filter((l) => progress.levels[l.id]);
  const records = STAGES.map((s) => progress.survival?.[s.id]).filter((r): r is NonNullable<typeof r> => !!r);
  const bestWave = records.reduce((n, r) => Math.max(n, r.waves), 0);
  const rows: [string, string][] = [['Level selesai', `${done.length} dari ${LEVELS.length}`], ['Bintang', `${totalStars(progress)} dari ${LEVELS.length * 3}`], ['Tanaman terbuka', `${unlockedPlants(progress).length} dari 10`], ['Rekor Survival', records.length ? `gelombang ${bestWave}` : 'belum ada']];
  for (const [k, v] of rows) dl.append(h('dt', {}, k), h('dd', {}, v));
  openDialog({
    title: 'Pemain Lokal',
    body: h('div', { class: 'dialog__body', style: 'padding:0' },
      h('div', { class: 'step-art' }, img(spriteDataUrl('plant', 'lutio'), "Luti'o")),
      h('p', {}, 'Tanpa akun dan tanpa profil. Progresmu tersimpan di perangkat ini.'),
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
    menuItem('Survival', () => ctx.go('survival')),
    menuItem('Challenge', () => ctx.go('challenge')),
    menuItem('Ensiklopedia', () => { openEncyclopedia(ctx.shell.progress.get(), () => undefined); }),
    menuItem('Pemain Lokal', () => playerPanel(ctx.shell.progress.get())),
    menuItem('Pengaturan', () => ctx.shell.settings.open()),
    menuItem('Kredit', () => ctx.go('credits')));

  const cast = h('div', { class: 'title__cast', 'aria-hidden': 'true' },
    img(spriteDataUrl('plant', 'suryasprout')), img(spriteDataUrl('plant', 'barabiji')),
    img(spriteDataUrl('plant', 'lutio'), '', 'hero'),
    img(spriteDataUrl('plant', 'pakuperisai')), img(spriteDataUrl('zombie', 'abdul')));

  const art = h('div', { class: 'title__art', 'aria-hidden': 'true' },
    h('div', { class: 'cloud cloud--1' }), h('div', { class: 'cloud cloud--2' }), cast);

  paintEnvArt(art, 'halaman', 'title');
  const sceneBg = art.style.backgroundImage;   // dipakai lagi (diburamkan) di belakang panel kaca
  const panel = h('div', { class: 'title__panel' },
    h('div', { class: 'title__logo' }, h('h1', { class: 'title__wordmark', 'aria-label': `${APP_INFO.shortName}: ${APP_INFO.tagline}` }, titleLogo())),
    menu,
    h('div', { class: 'title__foot' },
      h('span', { class: 'brand-plate' }, img(asset('branding/engyourbae-logo-original.png'), APP_INFO.developer)),
      h('span', {}, APP_INFO.copyright)));

  const root = h('section', { class: 'title', 'aria-label': 'Layar judul' }, art, panel);
  if (sceneBg) root.style.setProperty('--scene', sceneBg);
  return { el: root, focus: () => first.focus() };
}
