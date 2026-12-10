import Phaser from 'phaser';
import { THEME } from './data/config';
import { BootScene } from './scenes/BootScene';
import { BattlefieldScene } from './scenes/BattlefieldScene';
import type { GameSession } from './session';

export function createGame(parent: HTMLElement, session: GameSession): Phaser.Game {
  // Render pada piksel fisik layar agar tidak buram; dibatasi 2.5 demi performa.
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const size = () => ({ w: Math.round((parent.clientWidth || 800) * dpr), h: Math.round((parent.clientHeight || 360) * dpr) });
  const game = new Phaser.Game({
    type: Phaser.AUTO,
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
  game.events.once(Phaser.Core.Events.DESTROY, () => ro.disconnect());
  return game;
}
