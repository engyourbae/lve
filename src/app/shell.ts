import { APP_INFO } from '../game/data/config';
import { SettingsPanel } from './SettingsPanel';
import { SettingsStore } from './settings';

export interface Shell {
  gameHost: HTMLElement;
  settings: SettingsPanel;
  store: SettingsStore;
}

/** Membangun shell DOM aksesibel: header, area game, footer copyright. */
export function buildShell(root: HTMLElement): Shell {
  const doc = root.ownerDocument;
  const store = new SettingsStore();

  const header = doc.createElement('header');
  header.className = 'topbar';
  const brand = doc.createElement('span');
  brand.className = 'topbar__brand';
  brand.textContent = APP_INFO.shortName;
  const settings = new SettingsPanel(store, doc);
  header.append(brand, settings.root);

  const main = doc.createElement('main');
  main.className = 'stage';
  main.id = 'game-host';
  main.setAttribute('aria-label', APP_INFO.name);

  const footer = doc.createElement('footer');
  footer.className = 'footer';
  const logo = doc.createElement('img');
  logo.src = `${import.meta.env.BASE_URL}branding/engyourbae-logo-original.png`;
  logo.alt = APP_INFO.developer;
  logo.width = 20; logo.height = 20;
  const copy = doc.createElement('span');
  copy.textContent = APP_INFO.copyright;
  footer.append(logo, copy);

  root.replaceChildren(header, main, footer);
  return { gameHost: main, settings, store };
}
