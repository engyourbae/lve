import { APP_INFO } from '../game/data/config';
import { SettingsPanel } from './SettingsPanel';
import { SettingsStore, persistSettings } from './settings';
import { ProgressStore } from './progress';
import type { KV } from './storage';

export interface Shell {
  root: HTMLElement;
  screenHost: HTMLElement;
  settings: SettingsPanel;
  store: SettingsStore;
  /** Progres kampanye (level selesai + bintang). Aman tanpa localStorage. */
  progress: ProgressStore;
}

/** Peristiwa dokumen: progres direset/diimpor lewat Pengaturan. `detail.kind` = 'reset' | 'import'. */
export const PROGRESS_CHANGED = 'lve:progress-changed';

export const asset = (p: string): string => `${import.meta.env.BASE_URL}${p}`;

/** Shell DOM aksesibel: topbar (+Pengaturan), host layar, footer copyright. */
export function buildShell(root: HTMLElement, initial: Partial<import('./settings').SettingsState> = {}, kv: KV | null = null): Shell {
  const doc = root.ownerDocument;
  const store = new SettingsStore(initial);
  persistSettings(store, kv);
  const progress = new ProgressStore(kv);

  const header = doc.createElement('header');
  header.className = 'topbar';
  const left = doc.createElement('div');
  left.className = 'topbar__left';
  const brand = doc.createElement('span');
  brand.className = 'topbar__brand';
  brand.textContent = APP_INFO.shortName;
  left.append(brand);
  const settings = new SettingsPanel(store, doc, {
    progress,
    // Layar yang sedang tampil menyimpan salinan progres lama; main.ts mendengarkan ini dan kembali ke judul.
    changed: (kind) => doc.dispatchEvent(new CustomEvent(PROGRESS_CHANGED, { detail: { kind } }))
  });
  header.append(left, settings.root);

  const main = doc.createElement('main');
  main.className = 'screen';
  main.id = 'screen-host';
  main.setAttribute('aria-label', APP_INFO.name);

  const footer = doc.createElement('footer');
  footer.className = 'footer';
  const logo = doc.createElement('img');
  logo.src = asset('branding/engyourbae-logo-original.png');
  logo.alt = APP_INFO.developer;
  logo.width = 18; logo.height = 18;
  const copy = doc.createElement('span');
  copy.textContent = APP_INFO.copyright;
  footer.append(logo, copy);

  root.replaceChildren(header, main, footer);
  return { root, screenHost: main, settings, store, progress };
}
