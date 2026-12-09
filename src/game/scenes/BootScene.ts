import Phaser from 'phaser';
import { APP_INFO, THEME } from '../data/config';

/** Scene boot/title placeholder Stage 01 — bukan gameplay. */
export class BootScene extends Phaser.Scene {
  private title?: Phaser.GameObjects.Text;
  private subtitle?: Phaser.GameObjects.Text;

  constructor() { super('boot'); }

  create(): void {
    this.title = this.add.text(0, 0, APP_INFO.shortName, {
      fontFamily: 'system-ui, sans-serif', fontSize: '56px', color: THEME.text, fontStyle: 'bold'
    }).setOrigin(0.5);
    this.subtitle = this.add.text(0, 0, APP_INFO.tagline, {
      fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: THEME.accent
    }).setOrigin(0.5);

    this.layout(this.scale.width, this.scale.height);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    });
    this.game.events.emit('lve:ready');
  }

  private onResize(size: Phaser.Structs.Size): void {
    this.layout(size.width, size.height);
  }

  private layout(width: number, height: number): void {
    this.title?.setPosition(width / 2, height / 2 - 28);
    this.subtitle?.setPosition(width / 2, height / 2 + 28);
  }
}
