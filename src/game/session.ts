import { TypedEmitter } from './events';
import type { StageDef } from './data/stages';
import type { PlantId } from './data/plants';
import { PLANT_BY_ID } from './data/plants';
import { Simulation } from './sim/Simulation';
import { FixedStepClock } from './sim/clock';
import type { GameEvent, PlaceFailReason, PlaceResult, RemoveResult } from './sim/types';
import type { SimMapDef } from './sim/waves';

export type Tool = 'plant' | 'remove';

export interface UiState {
  selectedPlant: PlantId | null;
  tool: Tool;
  reducedMotion: boolean;
  screenShake: boolean;
  /** Jeda dari UI (menu jeda / tab tersembunyi). Menghentikan simulasi. */
  paused: boolean;
}

interface Events {
  change: Readonly<UiState>;
  sim: GameEvent;
  notice: string;
  shake: undefined;
  ready: undefined;
  /** Dipancarkan scene tiap frame (HUD membaca keadaan sim; ringan). */
  frame: undefined;
  /** Dipancarkan setelah simulasi baru dibuat (restart); view harus membuang semua entitas lama. */
  restart: Simulation;
}

export const PLACE_FAIL_TEXT: Record<PlaceFailReason, string> = {
  'insufficient-sun': 'Sun tidak cukup',
  cooldown: 'Kartu masih cooldown',
  occupied: 'Petak sudah terisi',
  'out-of-bounds': 'Arahkan ke petak kebun',
  paused: 'Permainan sedang dijeda',
  'not-running': 'Permainan sudah selesai',
  'not-available': 'Tanaman belum tersedia di peta ini'
};

/**
 * Sesi permainan: pemilik Simulation + jam langkah tetap + keadaan UI. Satu-satunya saluran antara DOM (HUD, kartu)
 * dan scene Phaser. Restart membuat Simulation baru sehingga seluruh keadaan lama otomatis terbuang.
 */
export class GameSession extends TypedEmitter<Events> {
  sim: Simulation;
  readonly clock = new FixedStepClock();
  private ui: UiState;
  private offSim: () => void = () => undefined;
  private attempt = 0;
  private disposed = false;

  constructor(readonly stage: StageDef, readonly mapDef: SimMapDef, private seed: number, ui: Pick<UiState, 'reducedMotion' | 'screenShake'>) {
    super();
    this.ui = { selectedPlant: null, tool: 'plant', paused: false, ...ui };
    this.sim = this.makeSim();
  }

  private makeSim(): Simulation {
    const sim = new Simulation({ map: this.mapDef, seed: this.seed, fx: this.stage.env.fx, envId: this.stage.env.id });
    this.offSim = sim.on((e) => this.emit('sim', e));
    return sim;
  }

  get state(): Readonly<UiState> { return this.ui; }
  get currentSeed(): number { return this.seed; }
  get attempts(): number { return this.attempt; }
  /** Simulasi hanya maju saat berjalan dan tidak dijeda. */
  get running(): boolean { return this.sim.status === 'running' && !this.ui.paused; }

  patch(p: Partial<UiState>): void {
    if (this.disposed) return;
    this.ui = { ...this.ui, ...p };
    this.emit('change', this.ui);
  }

  /** Dipanggil scene tiap frame dengan delta nyata (detik). Mengembalikan jumlah langkah simulasi. */
  advance(deltaSeconds: number): number {
    if (this.disposed || !this.running) return 0;
    const n = this.clock.consume(deltaSeconds);
    for (let i = 0; i < n && this.sim.status === 'running'; i++) this.sim.step();
    return n;
  }

  setPaused(paused: boolean): void {
    if (this.disposed || this.ui.paused === paused) return;
    this.sim.setPaused(paused);
    if (paused) this.clock.reset();
    this.patch({ paused });
  }

  select(plant: PlantId | null): void {
    this.patch({ selectedPlant: plant, tool: 'plant' });
  }
  setTool(tool: Tool): void {
    this.patch({ tool, selectedPlant: tool === 'remove' ? null : this.ui.selectedPlant });
  }
  clearSelection(): void { this.patch({ selectedPlant: null, tool: 'plant' }); }

  /** Aksi klik/ketuk pada petak: menanam (kartu terpilih) atau mencabut (alat cabut). */
  actAt(row: number, col: number): PlaceResult | RemoveResult | null {
    if (this.ui.tool === 'remove') {
      const r = this.sim.remove(row, col);
      if (r.ok) this.emit('notice', `Tanaman dicabut, +${r.refund} Sun`);
      else this.emit('notice', r.reason === 'empty' ? 'Tidak ada tanaman di petak ini' : r.reason === 'out-of-bounds' ? 'Arahkan ke petak kebun' : PLACE_FAIL_TEXT[r.reason]);
      return r;
    }
    const sel = this.ui.selectedPlant;
    if (!sel) return null;
    const r = this.sim.place(sel, row, col);
    if (r.ok) this.patch({ selectedPlant: null });
    else this.emit('notice', `${PLANT_BY_ID.get(sel)?.name ?? sel}: ${PLACE_FAIL_TEXT[r.reason]}`);
    return r;
  }

  /** Mulai ulang: simulasi baru (seed baru), jam & pilihan di-reset, view diberi tahu. */
  restart(seed?: number): void {
    if (this.disposed) return;
    this.offSim(); this.sim.dispose();
    this.attempt++;
    this.seed = (seed ?? ((this.seed * 1664525 + 1013904223 + this.attempt) >>> 0)) >>> 0;
    this.clock.reset();
    this.ui = { ...this.ui, selectedPlant: null, tool: 'plant', paused: false };
    this.sim = this.makeSim();
    this.emit('restart', this.sim);
    this.emit('change', this.ui);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.offSim(); this.sim.dispose(); this.clear();
  }
}
