import { APP_INFO } from '../../game/data/config';
import { openDialog } from './dialog';
import { h } from './dom';

/** Sumber dan lisensi, disalin dari docs/ASSET-REGISTER.md. Perbarui keduanya bersamaan. */
export const LICENSES: readonly (readonly [string, string])[] = [
  ['Gambar karakter, zombie, latar, efek, ikon HUD', 'Orisinal (engyourbae), digambar dari kode'],
  ['Efek suara dan musik', 'Orisinal (engyourbae), dibangkitkan dari kode; tanpa berkas audio'],
  ['Logo engyourbae, ikon aplikasi, dan ilustrasi sampul', 'Diberikan pemilik proyek; hanya untuk branding LvE'],
  ['Gambar pratinjau tautan', 'Disusun dari ilustrasi sampul pemilik (skala seragam, tanpa peregangan)'],
  ['Phaser 4.2.1', 'Lisensi MIT'],
  ['Workbox (window, core, precaching, routing) 7.4.1', 'Lisensi MIT'],
  ['Huruf', 'Huruf sistem perangkat; tidak ada font web']
];

export function licenseList(): HTMLElement {
  const dl = h('dl', { class: 'license-list' });
  for (const [k, v] of LICENSES) dl.append(h('dt', {}, k), h('dd', {}, v));
  return dl;
}

export type InfoKind = 'about' | 'privacy' | 'credits';
const TITLES: Record<InfoKind, string> = { about: 'Tentang', privacy: 'Privasi', credits: 'Kredit dan lisensi' };

function content(kind: InfoKind): HTMLElement[] {
  if (kind === 'about') return [
    h('p', {}, `${APP_INFO.name} adalah game strategi pertahanan lajur: jaga kebun Wak We dari gelombang zombie.`),
    h('p', {}, 'Bisa dimainkan tanpa internet setelah aplikasi selesai dimuat.'),
    h('p', {}, `Situs: ${APP_INFO.productionUrl}`)
  ];
  if (kind === 'privacy') return [
    h('p', {}, 'LvE tidak memakai akun, iklan, pelacakan, atau analitik.'),
    h('p', {}, 'Jaringan hanya dipakai untuk memuat aplikasi dan pembaruannya. Penyedia situs (GitHub Pages) dapat mencatat data teknis seperti alamat IP saat halaman dimuat.'),
    h('p', {}, 'Progres dan pengaturan disimpan hanya di browser perangkat ini.'),
    h('p', {}, 'Cadangkan lewat Pengaturan, lalu Ekspor. Hapus progres lewat Pengaturan, lalu Reset progres. Menghapus data situs di browser juga menghapus semuanya.')
  ];
  return [licenseList(), h('p', {}, 'Nama karakter zombie adalah tokoh fiktif dan bukan representasi orang nyata.')];
}

export function openInfo(kind: InfoKind): void {
  openDialog({
    title: TITLES[kind],
    body: h('div', { class: 'info-body' }, ...content(kind), h('p', { class: 'settings__note' }, APP_INFO.copyright)),
    actions: [{ label: 'Tutup', kind: 'primary', autofocus: true }]
  });
}
