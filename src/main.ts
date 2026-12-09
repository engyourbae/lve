import './styles/main.css';
import { buildShell } from './app/shell';
import { installGlobalErrorHandlers, showFatalError } from './app/fallback';
import { registerServiceWorker } from './app/pwa';
import { App } from './app/router';
import { titleScreen } from './app/screens/title';
import { stagesScreen } from './app/screens/stages';
import { creditsScreen } from './app/screens/credits';
import { playScreen } from './app/screens/play';
import type { StageDef } from './game/data/stages';

const root = document.getElementById('app');
if (!root) throw new Error('Elemen #app tidak ditemukan');

installGlobalErrorHandlers(root);

try {
  const prefersReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shell = buildShell(root, { reducedMotion: prefersReduced });
  const applyDoc = () => {
    const s = shell.store.get();
    document.documentElement.dataset.reducedMotion = String(s.reducedMotion);
    document.documentElement.lang = s.language;
  };
  shell.store.subscribe(applyDoc);
  applyDoc();

  const app = new App(shell, {
    title: (ctx) => titleScreen(ctx),
    stages: (ctx) => stagesScreen(ctx),
    credits: (ctx) => creditsScreen(ctx),
    play: (ctx, stage) => playScreen(ctx, stage as StageDef)
  });
  app.show('title');
  registerServiceWorker();
} catch (error) {
  showFatalError(root, error);
}
