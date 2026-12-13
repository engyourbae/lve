import { APP_INFO } from '../../game/data/config';
import { asset } from '../shell';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { licenseList } from '../ui/info';

export function creditsScreen(ctx: AppCtx): ScreenInstance {
  const back = button('← Kembali', () => ctx.go('title'));
  const dl = h('dl', {},
    h('dt', {}, 'Pengembang'), h('dd', {}, APP_INFO.developer),
    h('dt', {}, 'Pemilik rumah'), h('dd', {}, 'Wak We'),
    h('dt', {}, 'Penjaga utama'), h('dd', {}, "Luti'o"),
    h('dt', {}, 'Mesin'), h('dd', {}, 'Phaser, Vite, TypeScript'),
    h('dt', {}, 'Seni'), h('dd', {}, 'Gambar orisinal LvE yang dibuat dari kode; ilustrasi final menyusul'),
    h('dt', {}, 'Situs'), h('dd', {}, APP_INFO.productionUrl));
  const el = h('section', { class: 'page', 'aria-labelledby': 'credits-h' },
    h('div', { class: 'page__head' }, back, h('h2', { id: 'credits-h' }, 'Kredit')),
    h('div', { class: 'credits' },
      h('span', { class: 'brand-plate' }, img(asset('branding/engyourbae-logo-original.png'), `Logo ${APP_INFO.developer}`)),
      h('h3', {}, APP_INFO.name), dl,
      h('h3', {}, 'Sumber dan lisensi'), licenseList(),
      h('p', {}, 'Nama karakter zombie adalah tokoh fiktif dan bukan representasi orang nyata.'),
      h('p', {}, APP_INFO.copyright)));
  return { el, focus: () => back.focus() };
}
