/**
 * Stage 09-V5: set ikon UI orisinal (SVG inline, digambar dari kode). Satu gaya dengan karakter V2/V3:
 * garis tepi tebal gelap, isi berwarna dengan cahaya kiri-atas. Dekoratif (aria-hidden): nama aksesibel
 * selalu datang dari teks/aria-label tombol, bukan dari ikon.
 */
export type IconName =
  | 'sun' | 'shovel' | 'book' | 'sound' | 'mute' | 'pause' | 'play' | 'gear' | 'star' | 'starOff'
  | 'lock' | 'check' | 'home' | 'retry' | 'next' | 'back' | 'close' | 'cart' | 'zombie' | 'coin'
  | 'trophy' | 'leaf' | 'help' | 'flag' | 'save';

const INK = '#3a210e';
const S = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;

/** Bintang lima sudut: titik (cx,cy) radius luar R, dalam r. */
function starPath(cx: number, cy: number, R: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r : R;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)} ${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}
const STAR = starPath(24, 25, 20, 9);

/** Isi `<svg viewBox="0 0 48 48">` tiap ikon. */
export const ICON_BODY: Readonly<Record<IconName, string>> = {
  sun: `<g stroke="#c27a00" stroke-width="3.2" stroke-linecap="round"><path d="M24 3v7M24 38v7M3 24h7M38 24h7M9 9l5 5M34 34l5 5M39 9l-5 5M14 34l-5 5"/></g><circle cx="24" cy="24" r="11.5" fill="#ffd23a" ${S}/><path d="M16 21a9 9 0 0 1 8-6" fill="none" stroke="#fff7c4" stroke-width="3" stroke-linecap="round"/><path d="M31 30a9 9 0 0 1-9 5" fill="none" stroke="#e08f00" stroke-width="2.4" stroke-linecap="round"/>`,
  shovel: `<path d="M30 4l7 7-5 5-7-7z" fill="#b07a3a" ${S}/><path d="M27 12L20 19" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/><path d="M27 12L20 19" stroke="#c99456" stroke-width="3" stroke-linecap="round"/><path d="M22 17l9 9-4 12c-2 4-8 6-13 1S9 30 13 28z" fill="#d5dbe1" ${S}/><path d="M17 30l6 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/><path d="M26 27l-3 8" stroke="#9aa6b2" stroke-width="2.2" stroke-linecap="round"/>`,
  book: `<path d="M6 10c7-3 13-2 18 3 5-5 11-6 18-3v28c-7-3-13-2-18 3-5-5-11-6-18-3z" fill="#fff1c9" ${S}/><path d="M24 13v28" stroke="${INK}" stroke-width="2.6"/><path d="M11 17c3-1 6-1 9 1M11 24c3-1 6-1 9 1M28 18c3-2 6-2 9-1M28 25c3-2 6-2 9-1" stroke="#a9803f" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M6 10l0 28" stroke="#e6cf92" stroke-width="2" opacity=".0"/>`,
  sound: `<path d="M6 18h8l10-8v28l-10-8H6z" fill="#fff1c9" ${S}/><path d="M31 17c4 4 4 10 0 14M36 12c7 7 7 17 0 24" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" fill="none"/>`,
  mute: `<path d="M6 18h8l10-8v28l-10-8H6z" fill="#cdbf9c" ${S}/><path d="M32 17l12 14M44 17L32 31" stroke="#e5352f" stroke-width="3.6" stroke-linecap="round"/>`,
  pause: `<rect x="9" y="7" width="12" height="34" rx="4" fill="#ffe9a8" ${S}/><rect x="27" y="7" width="12" height="34" rx="4" fill="#ffe9a8" ${S}/><path d="M13 12v14M31 12v14" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
  play: `<path d="M13 7l28 17-28 17z" fill="#ffe9a8" ${S}/><path d="M17 14l12 8" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>`,
  gear: `<path d="M21 4h6l1.4 5a14 14 0 0 1 4 2.3l5-1.5 3 5.2-3.7 3.7a14 14 0 0 1 0 4.6l3.7 3.7-3 5.2-5-1.5a14 14 0 0 1-4 2.3L27 44h-6l-1.4-5a14 14 0 0 1-4-2.3l-5 1.5-3-5.2 3.7-3.7a14 14 0 0 1 0-4.6L7.6 16l3-5.2 5 1.5a14 14 0 0 1 4-2.3z" fill="#c9d3dc" ${S}/><circle cx="24" cy="24" r="6.5" fill="#6b7886" ${S}/><path d="M13 14l4-2" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
  star: `<path d="${STAR}" fill="#ffc93c" ${S}/><path d="M24 11l3 8" stroke="#fff6c8" stroke-width="3" stroke-linecap="round"/><path d="M33 31l5 7" stroke="#e29a00" stroke-width="2.6" stroke-linecap="round"/>`,
  starOff: `<path d="${STAR}" fill="#6b5a3a" stroke="#2a1a0a" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 12l2.5 7" stroke="#9a8760" stroke-width="2.6" stroke-linecap="round"/>`,
  lock: `<path d="M14 21v-6a10 10 0 0 1 20 0v6" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M14 21v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#d5dbe1" stroke-width="3.2" stroke-linecap="round"/><rect x="8" y="20" width="32" height="23" rx="6" fill="#f0b43a" ${S}/><path d="M12 25h22" stroke="#ffe08a" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="31" r="3.5" fill="${INK}"/><path d="M24 33v5" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`,
  check: `<circle cx="24" cy="24" r="19" fill="#7ee081" ${S}/><path d="M14 25l7 7 14-15" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 25l7 7 14-15" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  home: `<path d="M6 23L24 7l18 16" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 23L24 7l18 16" fill="none" stroke="#d9573a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 22v19h28V22L24 10z" fill="#fff1c9" ${S}/><rect x="19" y="28" width="10" height="13" rx="3" fill="#b07a3a" ${S}/>`,
  retry: `<path d="M38 24a14 14 0 1 1-5-10.7" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M38 24a14 14 0 1 1-5-10.7" fill="none" stroke="#bfe9ff" stroke-width="4" stroke-linecap="round"/><path d="M26 5l10 2-4 9z" fill="#bfe9ff" ${S}/>`,
  next: `<path d="M6 18h20v-9l16 15-16 15v-9H6z" fill="#b7f08a" ${S}/><path d="M10 21h14" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
  back: `<path d="M42 18H22v-9L6 24l16 15v-9h20z" fill="#ffe9a8" ${S}/><path d="M38 21H24" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
  close: `<path d="M11 11l26 26M37 11L11 37" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M11 11l26 26M37 11L11 37" stroke="#ff9a8a" stroke-width="4.6" stroke-linecap="round"/>`,
  cart: `<path d="M8 13h34l-4 20H12z" fill="#b9824a" ${S}/><path d="M18 14l-1 18M26 14v18M34 14l1 18" stroke="#8a5a2a" stroke-width="2.2"/><rect x="6" y="9" width="38" height="7" rx="3" fill="#d9a468" ${S}/><circle cx="15" cy="37" r="5.5" fill="#3b3b46" ${S}/><circle cx="35" cy="37" r="5.5" fill="#3b3b46" ${S}/><circle cx="15" cy="37" r="2" fill="#d8c28a"/><circle cx="35" cy="37" r="2" fill="#d8c28a"/>`,
  zombie: `<ellipse cx="24" cy="25" rx="17" ry="18" fill="#9fcb6a" ${S}/><path d="M12 15c3-5 9-7 15-5" fill="none" stroke="#d8f0a8" stroke-width="3" stroke-linecap="round"/><circle cx="17" cy="22" r="5" fill="#fff" ${S}/><circle cx="31" cy="22" r="4" fill="#fff" ${S}/><circle cx="18" cy="23" r="1.8" fill="${INK}"/><circle cx="31" cy="23" r="1.8" fill="${INK}"/><path d="M15 34c4 3 14 3 18 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M20 33v3M25 34v3M30 33v3" stroke="${INK}" stroke-width="2"/>`,
  coin: `<circle cx="24" cy="24" r="19" fill="#ffc93c" ${S}/><circle cx="24" cy="24" r="13" fill="none" stroke="#c98a00" stroke-width="2.4"/><path d="M24 33V21M24 24c-5 0-8-3-8-7 5 0 8 2 8 7zM24 26c4 0 7-2 7-6-4 0-7 2-7 6z" fill="#8bd45a" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 15a14 14 0 0 1 8-6" fill="none" stroke="#fff6c8" stroke-width="3" stroke-linecap="round"/>`,
  trophy: `<path d="M14 6h20v12a10 10 0 0 1-20 0z" fill="#ffc93c" ${S}/><path d="M14 10H6c0 8 3 12 9 13M34 10h8c0 8-3 12-9 13" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M24 28v8M16 42h16l-2-6H18z" fill="#e6a82a" ${S}/><path d="M18 9v8" stroke="#fff6c8" stroke-width="3" stroke-linecap="round"/>`,
  leaf: `<path d="M8 40C6 20 18 8 40 8c1 22-10 34-28 32z" fill="#7fd36a" ${S}/><path d="M10 38C18 28 26 20 36 12" fill="none" stroke="#2f7a2f" stroke-width="2.6" stroke-linecap="round"/><path d="M14 22c4-5 10-8 16-9" fill="none" stroke="#d6ffb8" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>`,
  help: `<circle cx="24" cy="24" r="19" fill="#bfe9ff" ${S}/><path d="M17 19c0-5 4-8 8-8s8 3 8 7c0 5-6 6-8 10" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/><circle cx="25" cy="37" r="3" fill="${INK}"/>`,
  flag: `<path d="M12 6v38" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M12 8c8-4 14 4 24 0v20c-10 4-16-4-24 0z" fill="#e5352f" ${S}/><path d="M16 12c5-2 9 1 14 1" stroke="#ff9a8a" stroke-width="2.6" stroke-linecap="round" fill="none"/>`,
  save: `<path d="M8 6h28l6 6v30H8z" fill="#bfe9ff" ${S}/><rect x="14" y="6" width="18" height="12" rx="2" fill="#fff1c9" ${S}/><rect x="14" y="26" width="20" height="16" rx="2" fill="#fff" ${S}/><rect x="26" y="9" width="4" height="7" fill="${INK}"/>`
};

export const ICON_NAMES = Object.keys(ICON_BODY) as readonly IconName[];

/** SVG utuh sebagai string (untuk data URL atau innerHTML). */
export function iconSvg(name: IconName, extra = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" focusable="false" aria-hidden="true"${extra ? ` ${extra}` : ''}>${ICON_BODY[name]}</svg>`;
}

/** Elemen ikon dekoratif (span.ico berisi svg). Ukuran diatur CSS (`.ico` memakai 1em bila tidak diatur). */
export function icon(name: IconName, cls = ''): HTMLSpanElement {
  const s = document.createElement('span');
  s.className = `ico ico--${name}${cls ? ` ${cls}` : ''}`;
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = iconSvg(name);
  return s;
}

/** Baris bintang untuk n dari max. Dekoratif: pemanggil memberi role="img" + aria-label pada pembungkusnya. */
export function starRow(n: number, max = 3): HTMLSpanElement {
  const row = document.createElement('span');
  row.className = 'starrow';
  row.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < max; i++) row.append(icon(i < n ? 'star' : 'starOff', i < n ? 'is-on' : 'is-off'));
  return row;
}
