import Phaser from 'phaser';
import { THEME } from './data/config';
import { BootScene } from './scenes/BootScene';
import { BattlefieldScene } from './scenes/BattlefieldScene';
import type { GameSession } from './session';
import { captureDocumentListeners } from './systems/docListeners';

/** Lepas konteks WebGL segera saat game dihancurkan (tanpa menunggu pemulung memori); aman bila tidak ada WebGL. */
function releaseGl(game: Phaser.Game): void {
  try {
    const gl = (game.renderer as Phaser.Renderer.WebGL.WebGLRenderer | undefined)?.gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* tidak kritis */ }
}

/**
 * R5: tanpa antialias MSAA pada konteks WebGL. Tekstur sprite tetap dihaluskan filter tekstur (`antialias` Phaser tidak diubah);
 * yang berubah hanya tepi poligon polos (Graphics). Terukur 2,2× lebih cepat di renderer perangkat lunak, selisih piksel kecil
 * (docs/PROGRESS-LOG.md, Stage 10 R5). `?qa=…&aagl=1` menyalakannya lagi untuk perbandingan.
 */
function antialiasGL(): boolean {
  const q = new URLSearchParams(location.search);
  return q.has('qa') && q.get('aagl') === '1';
}

export function createGame(parent: HTMLElement, session: GameSession): Phaser.Game {
  // Render pada piksel fisik layar agar tidak buram; dibatasi 2.5 demi performa.
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const size = () => ({ w: Math.round((parent.clientWidth || 800) * dpr), h: Math.round((parent.clientHeight || 360) * dpr) });
  // R5: Phaser memasang pendengar `visibilitychange` yang tak pernah dilepas; tangkap lalu lepas saat dihancurkan (docListeners.ts).
  const captured = captureDocumentListeners(['visibilitychange']);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    render: { antialiasGL: antialiasGL() },
    parent,
    backgroundColor: THEME.background,
    scale: { mode: Phaser.Scale.NONE, width: size().w, height: size().h, zoom: 1 / dpr },
    input: { touch: { capture: false } },
    callbacks: { preBoot: (g) => { g.registry.set('session', session); g.registry.set('dpr', dpr); } },
    scene: [BootScene, BattlefieldScene]
  });
  const ro = new ResizeObserver(() => {
    const { w, h } = size();
    if (w !== game.scale.width || h !== game.scale.height) game.scale.resize(w, h);
  });
  ro.observe(parent);
  game.events.once(Phaser.Core.Events.STEP, () => captured.stop()); // VisibilityHandler dipanggil di start(), sebelum langkah pertama
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    ro.disconnect(); captured.release();
    window.onblur = null; window.onfocus = null; // Phaser menaruh penutup yang menahan game.events di sini
    releaseGl(game);
  });
  return game;
}
