import type { Shell } from './shell';
import type { StageDef } from '../game/data/stages';

export interface ScreenInstance { el: HTMLElement; destroy?: () => void; focus?: () => void }
export type ScreenName = 'title' | 'stages' | 'play' | 'credits';
export interface AppCtx { shell: Shell; go(name: 'title' | 'stages' | 'credits'): void; play(stage: StageDef): void }
type Factory = (ctx: AppCtx, arg?: StageDef) => ScreenInstance;

/** Router layar sederhana: satu layar aktif, siklus hidup eksplisit (destroy). */
export class App implements AppCtx {
  private current?: ScreenInstance;
  current_name: ScreenName | null = null;
  constructor(readonly shell: Shell, private factories: Record<ScreenName, Factory>) {}

  go(name: 'title' | 'stages' | 'credits'): void { this.show(name); }
  play(stage: StageDef): void { this.show('play', stage); }

  show(name: ScreenName, arg?: StageDef): void {
    this.current?.destroy?.();
    this.shell.screenHost.replaceChildren();
    this.shell.root.classList.toggle('app--play', name === 'play');
    const inst = this.factories[name](this, arg);
    this.current = inst; this.current_name = name;
    this.shell.screenHost.append(inst.el);
    inst.focus?.();
  }
}
