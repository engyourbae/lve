import { APP_INFO } from '../game/data/config';
import { SettingsStore, type Language } from './settings';

/**
 * Dropdown pengaturan DOM yang dapat diakses: tombol pemicu (aria-expanded),
 * panel dialog non-modal, fokus masuk/kembali, tutup via Escape / klik luar / tombol Tutup.
 */
export class SettingsPanel {
  readonly root: HTMLElement;
  private readonly trigger: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private isOpen = false;

  constructor(private readonly store: SettingsStore, private readonly doc: Document = document) {
    this.root = doc.createElement('div');
    this.root.className = 'settings';

    this.trigger = doc.createElement('button');
    this.trigger.type = 'button';
    this.trigger.className = 'settings__trigger';
    this.trigger.id = 'settings-trigger';
    this.trigger.textContent = 'Pengaturan';
    this.trigger.setAttribute('aria-haspopup', 'dialog');
    this.trigger.setAttribute('aria-expanded', 'false');
    this.trigger.setAttribute('aria-controls', 'settings-panel');

    this.panel = doc.createElement('section');
    this.panel.id = 'settings-panel';
    this.panel.className = 'settings__panel';
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-labelledby', 'settings-title');
    this.panel.hidden = true;
    this.panel.tabIndex = -1;

    this.build();
    this.root.append(this.trigger, this.panel);

    this.trigger.addEventListener('click', () => (this.isOpen ? this.close(true) : this.open()));
    this.panel.addEventListener('keydown', (e) => this.onPanelKey(e));
    doc.addEventListener('pointerdown', this.onOutside);
    doc.addEventListener('keydown', this.onDocKey);
  }

  get expanded(): boolean { return this.isOpen; }

  open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.panel.hidden = false;
    this.trigger.setAttribute('aria-expanded', 'true');
    (this.panel.querySelector<HTMLElement>('input,select,button') ?? this.panel).focus();
  }

  close(returnFocus = false): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.panel.hidden = true;
    this.trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) this.trigger.focus();
  }

  destroy(): void {
    this.doc.removeEventListener('pointerdown', this.onOutside);
    this.doc.removeEventListener('keydown', this.onDocKey);
    this.root.remove();
  }

  private onOutside = (e: Event): void => {
    if (this.isOpen && !this.root.contains(e.target as Node)) this.close(false);
  };

  private onDocKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.isOpen) { e.preventDefault(); this.close(true); }
  };

  /** Fokus tetap berada di dalam panel selama terbuka (Tab loop). */
  private onPanelKey(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const items = Array.from(this.panel.querySelectorAll<HTMLElement>('input,select,button'));
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = this.doc.activeElement;
    if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  private build(): void {
    const d = this.doc;
    const title = d.createElement('h2');
    title.id = 'settings-title';
    title.textContent = 'Pengaturan';
    this.panel.append(title);

    const slider = (key: 'masterVolume' | 'musicVolume' | 'sfxVolume', label: string) => {
      const row = d.createElement('label');
      row.className = 'settings__row';
      const text = d.createElement('span');
      const out = d.createElement('output');
      const input = d.createElement('input');
      input.type = 'range'; input.min = '0'; input.max = '100'; input.step = '1';
      input.value = String(this.store.get()[key]);
      out.textContent = `${input.value}%`;
      text.textContent = label;
      input.addEventListener('input', () => {
        this.store.set(key, Number(input.value));
        out.textContent = `${this.store.get()[key]}%`;
      });
      row.append(text, input, out);
      this.panel.append(row);
    };
    slider('masterVolume', 'Volume utama');
    slider('musicVolume', 'Volume musik');
    slider('sfxVolume', 'Volume efek');

    const motionRow = d.createElement('label');
    motionRow.className = 'settings__row';
    const motionText = d.createElement('span');
    motionText.textContent = 'Kurangi gerakan';
    const motion = d.createElement('input');
    motion.type = 'checkbox';
    motion.checked = this.store.get().reducedMotion;
    motion.addEventListener('change', () => this.store.set('reducedMotion', motion.checked));
    motionRow.append(motionText, motion);

    const shakeRow = d.createElement('label');
    shakeRow.className = 'settings__row';
    const shakeText = d.createElement('span');
    shakeText.textContent = 'Getar layar';
    const shake = d.createElement('input');
    shake.type = 'checkbox';
    shake.checked = this.store.get().screenShake;
    shake.addEventListener('change', () => this.store.set('screenShake', shake.checked));
    shakeRow.append(shakeText, shake);

    const muteRow = d.createElement('label');
    muteRow.className = 'settings__row';
    const muteText = d.createElement('span');
    muteText.textContent = 'Bisukan suara';
    const mute = d.createElement('input');
    mute.type = 'checkbox';
    mute.checked = this.store.get().muted;
    mute.addEventListener('change', () => this.store.set('muted', mute.checked));
    this.store.subscribe((st) => { mute.checked = st.muted; });
    muteRow.append(muteText, mute);

    const fsRow = d.createElement('div');
    fsRow.className = 'settings__row';
    const fsText = d.createElement('span');
    fsText.textContent = 'Layar penuh';
    const fs = d.createElement('button');
    fs.type = 'button';
    fs.className = 'btn';
    const canFs = typeof d.documentElement.requestFullscreen === 'function' && d.fullscreenEnabled !== false;
    fs.textContent = canFs ? 'Nyalakan/matikan' : 'Tidak didukung';
    fs.disabled = !canFs;
    fs.addEventListener('click', () => {
      if (d.fullscreenElement) void d.exitFullscreen?.();
      else void d.documentElement.requestFullscreen?.().catch(() => undefined);
    });
    fsRow.append(fsText, fs);

    const langRow = d.createElement('label');
    langRow.className = 'settings__row';
    const langText = d.createElement('span');
    langText.textContent = 'Bahasa';
    const lang = d.createElement('select');
    for (const [v, t] of [['id', 'Bahasa Indonesia'], ['en', 'English']] as const) {
      const o = d.createElement('option');
      o.value = v; o.textContent = t;
      lang.append(o);
    }
    lang.value = this.store.get().language;
    lang.addEventListener('change', () => this.store.set('language', lang.value as Language));
    langRow.append(langText, lang);

    const note = d.createElement('p');
    note.className = 'settings__note';
    note.textContent = 'Pengaturan disimpan otomatis di perangkat ini (jika penyimpanan browser tersedia).';

    const close = d.createElement('button');
    close.type = 'button';
    close.className = 'settings__close';
    close.textContent = 'Tutup';
    close.addEventListener('click', () => this.close(true));

    const about = d.createElement('div');
    about.className = 'settings__about';
    const logo = d.createElement('img');
    logo.src = `${import.meta.env?.BASE_URL ?? '/'}branding/engyourbae-logo-original.png`;
    logo.alt = 'engyourbae'; logo.width = 28; logo.height = 28;
    const copy = d.createElement('span');
    copy.textContent = `${APP_INFO.name} · ${APP_INFO.copyright}`;
    about.append(logo, copy);

    this.panel.append(motionRow, shakeRow, muteRow, fsRow, langRow, note, close, about);
  }
}
