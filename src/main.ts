import './styles/main.css';
import './styles/stage06.css';
import './styles/stage07.css';
import './styles/stage08.css';
import './styles/stage09.css';
import './styles/stage09v5.css';
import './styles/stage10.css';
import { buildShell, PROGRESS_CHANGED } from './app/shell';
import { Toast } from './app/ui/Toast';
import { openDialog } from './app/ui/dialog';
import { canvasAvailable, installGlobalErrorHandlers, showFatalError } from './app/fallback';
import { registerServiceWorker } from './app/pwa';
import { App } from './app/router';
import { titleScreen } from './app/screens/title';
import { stagesScreen } from './app/screens/stages';
import { survivalScreen } from './app/screens/survival';
import { challengeScreen } from './app/screens/challenge';
import { cardsScreen } from './app/screens/cards';
import { probeStorage, STORAGE_ERROR } from './app/storage';
import { warnStorage } from './app/ui/storageWarning';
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
    if (!canvasAvailable()) {
      showFatalError(host, new Error('Canvas 2D tidak tersedia'), 'Browser ini tidak bisa menggambar game (Canvas tidak tersedia). Perbarui browser atau buka dengan Chrome, lalu tekan Coba lagi.');
      return;
    }
    // PNG opsional di public/art/ dimuat dulu; jika kosong/gagal, semua gambar dibuat dari kode.
    await loadArtOverrides(artFiles, import.meta.env.BASE_URL);
    const prefersReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { kv, state: storageState } = probeStorage();
    const shell = buildShell(host, loadSettings(kv, { reducedMotion: prefersReduced }), kv);
    const applyDoc = () => {
      const s = shell.store.get();
      document.documentElement.dataset.reducedMotion = String(s.reducedMotion);
      document.documentElement.lang = 'id'; // semua teks game Bahasa Indonesia; `s.language` baru dipakai bila ada terjemahan (R1)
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
    if (storageState !== 'ok') warnStorage(storageState);

    // Progres direset/diimpor lewat Pengaturan: layar yang terbuka memegang salinan lama, jadi kembali ke judul.
    const notice = new Toast();
    notice.el.classList.replace('toast', 'app-notice'); // bukan kelas `toast`: uji lama memakai locator('.toast') untuk toast dalam game
    host.parentElement?.append(notice.el);
    document.addEventListener(PROGRESS_CHANGED, (e) => {
      const kind = (e as CustomEvent<{ kind: string }>).detail?.kind;
      app.show('title');
      notice.show(kind === 'import' ? 'Progres berhasil diimpor.' : 'Progres direset.', 3200);
    });

    // Gagal tulis di tengah permainan: cukup pemberitahuan, tidak memotong ronde.
    document.addEventListener(STORAGE_ERROR, () => notice.show('Progres gagal disimpan. Penyimpanan penuh atau diblokir.', 5000));

    registerServiceWorker({
      info: (m) => notice.show(m, 4000),
      ask: (apply, later) => openDialog({
        title: 'Versi baru tersedia',
        body: 'LvE punya pembaruan. Progres dan pengaturanmu tetap aman di perangkat ini. Muat ulang sekarang, atau nanti saat siap.',
        actions: [{ label: 'Nanti', kind: 'ghost', onClick: later }, { label: 'Muat ulang', kind: 'primary', autofocus: true, onClick: apply }],
        onClose: later
      })
    }, () => app.current_name !== 'play');
  } catch (error) {
    showFatalError(host, error);
  }
}

void boot(root);
