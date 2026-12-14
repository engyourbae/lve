import { APP_INFO } from '../../game/data/config';
import { LEVELS } from '../../game/data/levels';
import { PLANTS } from '../../game/data/plants';
import { ZOMBIES } from '../../game/data/zombies';
import { STAGES } from '../../game/data/stages';
import { NPCS } from '../../game/data/npcs';
import { spriteDataUrl } from '../../game/art/sprites';
import { asset } from '../shell';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { icon } from '../ui/icons';
import { licenseList } from '../ui/info';
import { npcPortrait } from '../ui/npcView';

/** Kartu kecil: judul bagian + isi. Semua kartu memakai gaya kaca (liquid glass) yang sama dengan menu judul. */
const card = (id: string, title: string, ...kids: (HTMLElement | null)[]): HTMLElement =>
  h('section', { class: 'cr-card', 'aria-labelledby': id }, h('h3', { id }, title), ...kids.filter((k): k is HTMLElement => k !== null));

export function creditsScreen(ctx: AppCtx): ScreenInstance {
  const back = button('← Kembali', () => ctx.go('title'));

  // Hero: ilustrasi sampul + nama + lencana kemampuan
  const hero = h('div', { class: 'cr-hero' },
    img(asset('branding/lve-art.webp'), "Ilustrasi sampul Luti'o vs Everybody: Luti'o mengintip dari balik daun, zombie berdiri di bawah bulan", 'cr-hero__art'),
    h('div', { class: 'cr-hero__txt' },
      h('h3', { class: 'cr-hero__title' }, APP_INFO.name),
      h('p', { class: 'cr-hero__sub' }, 'Jaga kebun Wak We dari gelombang zombie. Game strategi pertahanan lajur bergaya retro, dibuat untuk dimainkan di mana saja.'),
      h('ul', { class: 'cr-badges', 'aria-label': 'Ciri aplikasi' },
        ...['Bisa offline', 'Tanpa akun', 'Tanpa iklan', 'Data hanya di perangkatmu'].map((t) => h('li', {}, t)))));

  // Angka isi game, dihitung dari data (bukan ditulis tangan)
  const facts: [number, string][] = [[LEVELS.length, 'level'], [PLANTS.length, 'tanaman'], [ZOMBIES.length, 'zombie'], [STAGES.length, 'lingkungan']];
  const stats = h('ul', { class: 'cr-stats', 'aria-label': 'Isi permainan' },
    ...facts.map(([n, l]) => h('li', {}, h('b', {}, String(n)), h('span', {}, l))),
    h('li', {}, h('b', {}, '2'), h('span', {}, 'mode ekstra')));

  const lutio = h('li', { class: 'cr-who' },
    img(spriteDataUrl('plant', 'lutio'), ''),
    h('div', {}, h('b', {}, "Luti'o"), h('small', {}, 'Penjaga utama'), h('p', {}, 'Penjaga kebun yang tenang, mengintip dari balik daun sebelum beraksi.')));
  const people = h('ul', { class: 'cr-who-list' },
    lutio,
    ...NPCS.map((n) => h('li', { class: 'cr-who' }, npcPortrait(n.id, 'calm'), h('div', {}, h('b', {}, n.name), h('small', {}, n.role), h('p', {}, n.trait)))));
  for (const i of people.querySelectorAll('img')) { i.alt = ''; i.setAttribute('aria-hidden', 'true'); }

  const dev = h('div', { class: 'cr-dev' },
    h('span', { class: 'brand-plate' }, img(asset('branding/engyourbae-logo-original.png'), `Logo ${APP_INFO.developer}`)),
    h('div', {}, h('b', {}, APP_INFO.developer), h('p', {}, 'Pengembang: konsep, desain, gambar dari kode, musik dan efek suara prosedural, serta seluruh kode permainan.')));

  const tech = h('ul', { class: 'cr-chips', 'aria-label': 'Teknologi' },
    ...['Phaser', 'Vite', 'TypeScript', 'Web Audio', 'Canvas 2D', 'PWA'].map((t) => h('li', {}, t)));

  const el = h('section', { class: 'page page--credits', 'aria-labelledby': 'credits-h' },
    h('div', { class: 'page__head' }, back, h('h2', { id: 'credits-h' }, 'Kredit')),
    h('div', { class: 'credits cr' },
      hero, stats,
      card('cr-dev-h', 'Pengembang', dev),
      card('cr-who-h', 'Penghuni kebun', people),
      card('cr-tech-h', 'Dibuat dengan', tech,
        h('p', {}, 'Gambar karakter, zombie, lingkungan, dan ikon dibuat dari kode. Musik dan efek suara dibangkitkan langsung oleh peramban. Ikon aplikasi dan ilustrasi sampul diberikan oleh pemilik proyek.')),
      card('cr-lic-h', 'Sumber dan lisensi', licenseList()),
      h('div', { class: 'cr-thanks' },
        h('span', { class: 'cr-thanks__ico', 'aria-hidden': 'true' }, icon('star')),
        h('p', {}, 'Terima kasih sudah bermain dan menjaga kebun Wak We.'),
        h('p', { class: 'cr-small' }, 'Nama karakter zombie adalah tokoh fiktif dan bukan representasi orang nyata.'),
        h('p', { class: 'cr-small' }, `Situs: ${APP_INFO.productionUrl}`),
        h('p', { class: 'cr-copy' }, APP_INFO.copyright))));
  el.style.setProperty('--cr-art', `url("${asset('branding/lve-art.webp')}")`);
  return { el, focus: () => back.focus() };
}
