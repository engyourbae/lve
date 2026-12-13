import { h, img } from './dom';
import type { PlantVisualDef } from '../../game/data/plants';
import { spriteDataUrl } from '../../game/art/sprites';
import { icon } from './icons';

export type CardState = 'ready' | 'selected' | 'disabled' | 'cooldown';

/** Kartu tanaman: nama, ilustrasi, harga Sun, status (siap/terpilih/tidak cukup Sun/cooldown). */
export class PlantCard {
  readonly el: HTMLButtonElement;
  private cd: HTMLElement;
  private cdTimer = 0;
  private unaffordable = false;
  private selected = false;
  private cooling = false;
  private cost: number;
  private costEl: HTMLElement;
  private numEl: HTMLElement;

  constructor(readonly def: PlantVisualDef, readonly index: number, onActivate: (c: PlantCard) => void) {
    this.cost = def.provisionalCost;
    this.numEl = h('span', { class: 'card__num' }, String(def.provisionalCost));
    this.costEl = h('span', { class: 'card__cost' }, icon('sun'), this.numEl);
    this.cd = h('span', { class: 'card__cd', 'aria-hidden': 'true' });
    this.el = h('button', { type: 'button', class: 'card', 'data-plant': def.id, 'aria-pressed': 'false',
      'aria-label': `${def.name}, ${def.category}, ${def.provisionalCost} Sun`, onClick: (() => onActivate(this)) as EventListener },
      h('span', { class: 'card__key', 'aria-hidden': 'true' }, String((index + 1) % 10)),
      img(spriteDataUrl('plant', def.id), ''),
      h('span', { class: 'card__name' }, def.name),
      this.costEl,
      this.cd);
  }

  get state(): CardState {
    return this.cooling ? 'cooldown' : this.unaffordable ? 'disabled' : this.selected ? 'selected' : 'ready';
  }
  get available(): boolean { return !this.cooling && !this.unaffordable; }

  /** Biaya efektif (setelah efek lingkungan). Bisa berbeda dari harga dasar kartu. */
  setCost(cost: number): void {
    this.cost = cost;
    this.numEl.textContent = String(cost);
    this.el.setAttribute('aria-label', `${this.def.name}, ${this.def.category}, ${cost} Sun`);
  }
  get currentCost(): number { return this.cost; }

  setSun(sun: number): void {
    this.unaffordable = this.cost > sun;
    this.sync();
  }
  setSelected(v: boolean): void { this.selected = v; this.el.setAttribute('aria-pressed', String(v)); }

  /** Animasi cooldown visual selama `seconds`. */
  startCooldown(seconds: number, onDone?: () => void): void {
    this.cooling = true; this.sync();
    const t0 = performance.now(), ms = seconds * 1000;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      this.setCooldownFraction(1 - p);
      if (p < 1) this.cdTimer = requestAnimationFrame(tick); else { this.cooling = false; this.sync(); onDone?.(); }
    };
    cancelAnimationFrame(this.cdTimer);
    this.cdTimer = requestAnimationFrame(tick);
  }
  /** Cooldown dari simulasi: sisa 0..1 (0 = siap). Mengatur status & overlay sekaligus. */
  setCooldown(fraction: number): void {
    const f = Math.max(0, Math.min(1, fraction));
    const was = this.cooling;
    this.cooling = f > 0;
    this.setCooldownFraction(f);
    if (was !== this.cooling) this.sync();
  }
  setCooldownFraction(f: number): void { this.cd.style.setProperty('--cd', String(Math.max(0, Math.min(1, f)))); }
  destroy(): void { cancelAnimationFrame(this.cdTimer); }

  private sync(): void {
    const blocked = this.cooling || this.unaffordable;
    this.el.setAttribute('aria-disabled', String(blocked));
    this.el.classList.toggle('is-cooldown', this.cooling);
    this.el.title = this.cooling ? 'Sedang cooldown' : this.unaffordable ? 'Sun tidak cukup' : '';
  }
}
