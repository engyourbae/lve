import { TypedEmitter } from './events';
import type { StageDef } from './data/stages';
import type { PlantId } from './data/plants';

export interface PreviewState {
  stage: StageDef;
  selectedPlant: PlantId | null;
  reducedMotion: boolean;
  screenShake: boolean;
  paused: boolean;
}

interface Events {
  change: Readonly<PreviewState>;
  shake: undefined;
  notice: string;
  ready: undefined;
}

/** Jembatan DOM ↔ Phaser untuk mode pratinjau visual Stage 02. */
export class PreviewBridge extends TypedEmitter<Events> {
  private s: PreviewState;
  constructor(initial: PreviewState) { super(); this.s = initial; }
  get state(): Readonly<PreviewState> { return this.s; }
  patch(p: Partial<PreviewState>): void {
    this.s = { ...this.s, ...p };
    this.emit('change', this.s);
  }
}
