import { h } from './dom';

/** Notifikasi singkat (aria-live). */
export class Toast {
  readonly el: HTMLElement;
  private timer = 0;
  constructor() { this.el = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite', hidden: true }); }
  show(msg: string, ms = 2400): void {
    this.el.textContent = msg; this.el.hidden = false;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { this.el.hidden = true; }, ms);
  }
  destroy(): void { window.clearTimeout(this.timer); this.el.remove(); }
}
