import type { Shell } from './shell';
import type { StageDef } from '../game/data/stages';
import type { LevelDef } from '../game/data/levels';
import type { SimMapDef } from '../game/sim/waves';

export interface ScreenInstance { el: HTMLElement; destroy?: () => void; focus?: () => void }
export type ScreenName = 'title' | 'stages' | 'survival' | 'challenge' | 'cards' | 'play' | 'credits';
/** Satu sesi bermain: level + lingkungan + peta simulasi dengan kartu pilihan pemain. */
export interface PlayRun { level: LevelDef; stage: StageDef; map: SimMapDef }
export type ScreenArg = LevelDef | PlayRun;
export interface AppCtx {
  shell: Shell;
  go(name: 'title' | 'stages' | 'survival' | 'challenge' | 'credits'): void;
  /** Layar pilih kartu untuk sebuah level. */
  pick(level: LevelDef): void;
  play(run: PlayRun): void;
}
type Factory = (ctx: AppCtx, arg?: ScreenArg) => ScreenInstance;

/** Router layar sederhana: satu layar aktif, siklus hidup eksplisit (destroy). */
export class App implements AppCtx {
  private current?: ScreenInstance;
  current_name: ScreenName | null = null;
  constructor(readonly shell: Shell, private factories: Record<ScreenName, Factory>) {}

  go(name: 'title' | 'stages' | 'survival' | 'challenge' | 'credits'): void { this.show(name); }
  pick(level: LevelDef): void { this.show('cards', level); }
  play(run: PlayRun): void { this.show('play', run); }

  show(name: ScreenName, arg?: ScreenArg): void {
    this.current?.destroy?.();
    this.shell.screenHost.replaceChildren();
    this.shell.root.classList.toggle('app--play', name === 'play');
    const inst = this.factories[name](this, arg);
    this.current = inst; this.current_name = name;
    // R6: masuk layar dengan fade-slide singkat (kelas hanya untuk layar non-main; mati total saat reduced motion lewat aturan global ui.css)
    if (name !== 'play') inst.el.classList.add('screen-enter');
    this.shell.screenHost.append(inst.el);
    inst.focus?.();
  }
}
