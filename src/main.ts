import './styles/main.css';
import { buildShell } from './app/shell';
import { installGlobalErrorHandlers, showFatalError } from './app/fallback';
import { createGame } from './game/createGame';
import { registerServiceWorker } from './app/pwa';

const root = document.getElementById('app');
if (!root) throw new Error('Elemen #app tidak ditemukan');

installGlobalErrorHandlers(root);

try {
  const shell = buildShell(root);
  shell.store.subscribe((s) => {
    document.documentElement.dataset.reducedMotion = String(s.reducedMotion);
    document.documentElement.lang = s.language;
  });
  const game = createGame(shell.gameHost);
  window.addEventListener('pagehide', () => game.destroy(true));
  registerServiceWorker();
} catch (error) {
  showFatalError(root, error);
}
