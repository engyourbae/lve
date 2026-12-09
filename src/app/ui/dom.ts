export type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | number | boolean | EventListener | undefined | null>;

/** Pembuat elemen kecil. Atribut `on*` dipasang sebagai listener; `class` → className. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'class') el.className = String(v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}

export function button(label: string, onClick: () => void, cls = '', extra: Attrs = {}): HTMLButtonElement {
  return h('button', { type: 'button', class: `btn ${cls}`.trim(), onClick: onClick as EventListener, ...extra }, label);
}

export function img(src: string, alt = '', cls = ''): HTMLImageElement {
  return h('img', { src, alt, class: cls, draggable: 'false' });
}
