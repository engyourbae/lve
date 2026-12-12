import './styles/main.css';
import './styles/stage06.css';
import './styles/stage07.css';
import './styles/stage08.css';
import { buildShell } from './app/shell';
import { installGlobalErrorHandlers, showFatalError } from './app/fallback';
import { registerServiceWorker } from './app/pwa';
import { App } from './app/router';
import { titleScreen } from './app/screens/title';
import { stagesScreen } from './app/screens/stages';
import { survivalScreen } from './app/screens/survival';
import { challengeScreen } from './app/screens/challenge';
import { cardsScreen } from './app/screens/cards';
import { safeStorage } from './app/storage';
import { loadSettings } from './app/settings';
import type { PlayRun } from './app/router';
import type { LevelDef } from './game/data/levels';
import { creditsScreen } from './app/screens/credits';
import { playScreen } from './app/screens/play';
import artFiles from 'virtual:art-list';
import { loadArtOverrides } from './game/art/overrides';

const root = document.getElementById('app');
if (!root) throw new Error('Elemen #app tidak ditemukan');

installGlobalErrorHandlers(root);

async function boot(host: HTMLElement): Promise<void> {
  try {
    // PNG opsional di public/art/ dimuat dulu; jika kosong/gagal, semua gambar dibuat dari kode.
    await loadArtOverrides(artFiles, import.meta.env.BASE_URL);
    const prefersReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const kv = safeStorage();
    const shell = buildShell(host, loadSettings(kv, { reducedMotion: prefersReduced }), kv);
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
      survival: (ctx) => survivalScreen(ctx),
      challenge: (ctx) => challengeScreen(ctx),
      cards: (ctx, level) => cardsScreen(ctx, level as LevelDef),
      credits: (ctx) => creditsScreen(ctx),
      play: (ctx, run) => playScreen(ctx, run as PlayRun)
    });
    app.show('title');
    registerServiceWorker();
  } catch (error) {
    showFatalError(host, error);
  }
}

void boot(root);
