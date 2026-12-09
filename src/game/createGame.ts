import Phaser from 'phaser';
import { THEME } from './data/config';
import { BootScene } from './scenes/BootScene';
import { BattlefieldScene } from './scenes/BattlefieldScene';
import type { PreviewBridge } from './bridge';

export function createGame(parent: HTMLElement, bridge: PreviewBridge): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: THEME.background,
    scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.NO_CENTER, width: parent.clientWidth || 800, height: parent.clientHeight || 600 },
    input: { touch: { capture: false } },
    callbacks: { preBoot: (g) => g.registry.set('bridge', bridge) },
    scene: [BootScene, BattlefieldScene]
  });
}
