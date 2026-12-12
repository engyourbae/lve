/**
 * Stage 09-V4 — logo judul "Luti'o vs Everybody" (ORISINAL, dibuat dari kode SVG; bukan salinan logo lembar konsep).
 * Tidak menyentuh logo engyourbae. Lebar teks dikunci dengan textLength agar sama di semua font perangkat.
 * Dekoratif untuk pembaca layar: pemanggil memberi nama aksesibel pada <h1>.
 */
const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function s(tag: string, attrs: Record<string, string | number> = {}, ...kids: (SVGElement | string)[]): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const k of kids) el.append(k);
  return el;
}

const FONT = "'Arial Black','Segoe UI Black','Impact',system-ui,sans-serif";

export function titleLogo(): SVGElement {
  const id = `lvelogo-${++uid}`;
  const text = (t: string, x: number, y: number, size: number, len: number, fill: string, extra: Record<string, string | number> = {}): SVGElement =>
    s('text', { x, y, 'font-family': FONT, 'font-weight': 900, 'font-style': 'italic', 'font-size': size, textLength: len, lengthAdjust: 'spacingAndGlyphs', fill, 'stroke-linejoin': 'round', ...extra }, t);
  const leaf = (rot: number, scale: number): SVGElement => s('path', { d: 'M0 0C13-12 15-38 0-58C-15-38-13-12 0 0Z', transform: `translate(338 46) rotate(${rot}) scale(${scale})`, fill: `url(#${id}-leaf)`, stroke: '#12301a', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  const svg = s('svg', { viewBox: '0 0 420 158', class: 'title-logo', 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'xMidYMid meet' },
    s('defs', {},
      s('linearGradient', { id: `${id}-gold`, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#fff3b0' }), s('stop', { offset: 0.55, 'stop-color': '#ffc93c' }), s('stop', { offset: 1, 'stop-color': '#e8861a' })),
      s('linearGradient', { id: `${id}-cream`, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#ffffff' }), s('stop', { offset: 1, 'stop-color': '#cfe9c8' })),
      s('linearGradient', { id: `${id}-leaf`, x1: 0, y1: 0, x2: 1, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#c8f56a' }), s('stop', { offset: 1, 'stop-color': '#2f9a3a' }))),
    // tunas daun + permata mahkota Luti'o (emblem di kanan atas)
    leaf(-62, 0.5), leaf(-31, 0.62), leaf(0, 0.72), leaf(31, 0.62), leaf(62, 0.5),
    s('path', { d: 'M338 49l11 12-11 15-11-15z', fill: '#58e6d0', stroke: '#12301a', 'stroke-width': 3, 'stroke-linejoin': 'round' }),
    s('path', { d: 'M338 54l4 8-4 7-4-7z', fill: '#d9fff6' }),
    // "Luti'o": bayangan tebal (ekstrusi) + isi emas
    text("Luti'o", 14, 78, 66, 264, '#12301a', { transform: 'translate(0 5)', stroke: '#12301a', 'stroke-width': 11 }),
    text("Luti'o", 14, 78, 66, 264, `url(#${id}-gold)`, { stroke: '#12301a', 'stroke-width': 6, 'paint-order': 'stroke' }),
    // pita "vs"
    s('path', { d: 'M296 79l60-3 8 13-8 13-60-3 7-10z', fill: '#2f9a3a', stroke: '#12301a', 'stroke-width': 3, 'stroke-linejoin': 'round' }),
    text('VS', 308, 97, 22, 40, '#f4ffe0', { 'font-style': 'normal', stroke: '#12301a', 'stroke-width': 4, 'paint-order': 'stroke' }),
    // "EVERYBODY"
    text('EVERYBODY', 12, 140, 44, 372, '#12301a', { transform: 'translate(0 4)', stroke: '#12301a', 'stroke-width': 9 }),
    text('EVERYBODY', 12, 140, 44, 372, `url(#${id}-cream)`, { stroke: '#12301a', 'stroke-width': 5, 'paint-order': 'stroke' }),
    text('LAWAN ZOMBIE', 24, 154, 9, 150, '#9fe4c7', { 'font-style': 'normal', 'letter-spacing': 2 }));
  return svg;
}
