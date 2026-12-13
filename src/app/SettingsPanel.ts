import { APP_INFO } from '../game/data/config';
import { SettingsStore, type Language } from './settings';
import type { ProgressStore } from './progress';
import { exportProgress, importProgress } from './saveTransfer';
import { confirmDialog, openDialog } from './ui/dialog';
import { h } from './ui/dom';
import { icon } from './ui/icons';
import { openInfo, type InfoKind } from './ui/info';

/** Penghubung data progres (Stage 09 B): store progres + panggilan balik setelah progres diganti/direset. */
export interface SettingsData { progress: ProgressStore; changed(kind: 'reset' | 'import'): void }

/**
 * Dropdown pengaturan DOM yang dapat diakses: tombol pemicu (aria-expanded),
 * panel dialog non-modal, fokus masuk/kembali, tutup via Escape / klik luar / tombol Tutup.
 */
export class SettingsPanel {
  readonly root: HTMLElement;
  private readonly trigger: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private isOpen = false;

  constructor(private readonly store: SettingsStore, private readonly doc: Document = document, private readonly data?: SettingsData) {
    this.root = doc.createElement('div');
    this.root.className = 'settings';

    this.trigger = doc.createElement('button');
    this.trigger.type = 'button';
    this.trigger.className = 'settings__trigger';
    this.trigger.id = 'settings-trigger';
    const trigLabel = doc.createElement('span'); trigLabel.textContent = 'Pengaturan';
    this.trigger.append(icon('gear'), trigLabel);
    this.trigger.title = 'Pengaturan';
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
      if (v === 'en') { o.disabled = true; o.textContent = 'English (belum tersedia)'; } // R1: teks game baru Bahasa Indonesia; opsi mati tidak boleh dipilih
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
    close.className = 'btn settings__close';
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

    this.panel.append(motionRow, shakeRow, muteRow, fsRow, langRow);
    if (this.data) this.panel.append(this.buildData(this.data));
    const info = (label: string, kind: InfoKind) => h('button', { type: 'button', class: 'btn', onClick: (() => { this.close(true); openInfo(kind); }) as EventListener }, label);
    this.panel.append(note, h('section', { class: 'settings__data', 'aria-labelledby': 'settings-info-h' },
      h('h3', { id: 'settings-info-h' }, 'Informasi'),
      h('div', { class: 'settings__data-btns' }, info('Tentang', 'about'), info('Privasi', 'privacy'), info('Kredit dan lisensi', 'credits'))), close, about);
  }

  /** Bagian "Data progres": ekspor/impor teks dan reset dengan konfirmasi. Panel ditutup dulu agar fokus kembali ke pemicu yang terlihat. */
  private buildData(data: SettingsData): HTMLElement {
    const act = (fn: () => void) => () => { this.close(true); fn(); };
    const btn = (label: string, cls: string, fn: () => void) => h('button', { type: 'button', class: `btn ${cls}`.trim(), onClick: act(fn) as EventListener }, label);
    return h('section', { class: 'settings__data', 'aria-labelledby': 'settings-data-h' },
      h('h3', { id: 'settings-data-h' }, 'Data progres'),
      h('div', { class: 'settings__data-btns' },
        btn('Ekspor', '', () => this.openExport(data)),
        btn('Impor', '', () => this.openImport(data)),
        btn('Reset progres', 'btn--danger', () => this.openReset(data))));
  }

  private openReset(data: SettingsData): void {
    confirmDialog({
      title: 'Reset progres?',
      message: 'Semua bintang, rekor Survival, hasil Challenge, dan penanda "sudah dilihat" di perangkat ini akan dihapus. Pengaturan suara dan tampilan tidak berubah. Tindakan ini tidak bisa dibatalkan; ekspor dulu bila ingin menyimpan cadangan.',
      confirmLabel: 'Ya, hapus progres', cancelLabel: 'Batal', danger: true,
      onConfirm: () => { data.progress.reset(); data.changed('reset'); }
    });
  }

  private openExport(data: SettingsData): void {
    const text = exportProgress(data.progress.get());
    const area = h('textarea', { class: 'save-text', readonly: true, rows: 4, 'aria-label': 'Teks progres untuk disalin', spellcheck: 'false' });
    area.value = text;
    const status = h('p', { class: 'settings__note', role: 'status', 'aria-live': 'polite' });
    const copy = async (): Promise<void> => {
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch { /* jatuh ke salin manual */ }
      if (!ok) { area.focus(); area.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } }
      status.textContent = ok ? 'Tersalin. Simpan teks ini di tempat aman.' : 'Tidak bisa menyalin otomatis. Teks sudah terpilih; salin manual.';
    };
    openDialog({
      title: 'Ekspor progres',
      body: h('div', { style: 'display:grid;gap:8px' }, h('p', {}, 'Salin teks di bawah dan simpan (catatan, chat ke diri sendiri). Tempel di menu Impor untuk memulihkan progres di perangkat ini atau perangkat lain.'), area, status),
      actions: [{ label: 'Salin teks', kind: 'primary', keepOpen: true, autofocus: true, onClick: () => { void copy(); } }, { label: 'Tutup', kind: 'ghost' }]
    });
  }

  private openImport(data: SettingsData): void {
    const area = h('textarea', { class: 'save-text', rows: 4, 'aria-label': 'Tempel teks progres', 'aria-describedby': 'import-err', spellcheck: 'false', placeholder: 'LVE1.…' });
    const err = h('p', { class: 'form-error', id: 'import-err', role: 'alert' });
    const retry = h('button', { type: 'button', class: 'btn', hidden: true }, 'Coba lagi');
    retry.addEventListener('click', () => { area.value = ''; err.textContent = ''; area.removeAttribute('aria-invalid'); retry.hidden = true; area.focus(); });
    let handle: { close(): void } | null = null;
    handle = openDialog({
      title: 'Impor progres',
      body: h('div', { style: 'display:grid;gap:8px' }, h('p', {}, 'Tempel teks hasil Ekspor. Progres yang ada di perangkat ini akan diganti.'), area, err, retry),
      actions: [
        { label: 'Batal', kind: 'ghost' },
        { label: 'Impor', kind: 'primary', keepOpen: true, onClick: () => {
          const r = importProgress(area.value);
          if (!r.ok) { err.textContent = r.error; area.setAttribute('aria-invalid', 'true'); retry.hidden = false; area.focus(); return; }
          handle?.close();
          confirmDialog({
            title: 'Ganti progres?',
            message: `Teks sah dengan ${r.kept} catatan (level, Survival, Challenge). Progres yang sekarang akan diganti dan tidak bisa dikembalikan.`,
            confirmLabel: 'Ya, ganti progres', cancelLabel: 'Batal', danger: true,
            onConfirm: () => { data.progress.replace(r.progress); data.changed('import'); }
          });
        } }
      ]
    });
  }
}
