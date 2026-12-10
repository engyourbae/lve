import type { PlantId } from '../data/plants';
import type { ZombieId } from '../data/zombies';

export type EntityId = number;
export interface GridCell { row: number; col: number }

export type SimStatus = 'running' | 'won' | 'lost';
export type Lifecycle = 'alive' | 'dying';

export interface PlantEntity {
  id: EntityId; plant: PlantId; row: number; col: number;
  hp: number; maxHp: number; life: Lifecycle; dyingLeft: number;
  /** Timer serangan (penembak) atau produksi (produsen), detik. */
  timer: number;
  ultTimer?: number;
  placedAt: number;
}

export interface ZombieEntity {
  id: EntityId; zid: ZombieId; row: number; x: number;
  hp: number; maxHp: number; life: Lifecycle; dyingLeft: number;
  eating: EntityId | null; biteTimer: number; wave: number;
  slowLeft?: number; slow?: number;
  guardHp?: number; cd?: number; uses?: number; stun?: number;
}

export interface ProjectileEntity {
  id: EntityId; row: number; x: number; speed: number; damage: number; from: EntityId;
}

export type SunSource = 'sky' | 'plant';
export interface SunEntity {
  id: EntityId; source: SunSource; value: number;
  x: number; y: number; fromY: number; toY: number;
  fall: number; age: number; life: number;
}

export type GuardState = 'ready' | 'rolling' | 'spent';
export interface GuardEntity { row: number; state: GuardState; x: number }

export type PlaceFailReason =
  | 'not-running' | 'paused' | 'not-available' | 'out-of-bounds' | 'occupied' | 'cooldown' | 'insufficient-sun';

export type PlaceResult = { ok: true; id: EntityId; cost: number } | { ok: false; reason: PlaceFailReason };
export type RemoveResult = { ok: true; refund: number } | { ok: false; reason: 'not-running' | 'paused' | 'out-of-bounds' | 'empty' };

export type SunChangeReason = 'start' | 'collect' | 'place' | 'refund';

/** Peristiwa domain bertipe. Simulasi tidak mengenal Phaser/DOM; view & HUD berlangganan. */
export type GameEvent =
  | { type: 'plant-placed'; id: EntityId; plant: PlantId; row: number; col: number; cost: number }
  | { type: 'plant-removed'; id: EntityId; plant: PlantId; row: number; col: number; refund: number }
  | { type: 'plant-damaged'; id: EntityId; amount: number; by: EntityId }
  | { type: 'plant-died'; id: EntityId; plant: PlantId; row: number; col: number }
  | { type: 'placement-rejected'; plant: PlantId | null; row: number; col: number; reason: PlaceFailReason }
  | { type: 'resource-changed'; sun: number; delta: number; reason: SunChangeReason }
  | { type: 'sun-spawned'; id: EntityId; source: SunSource; row: number }
  | { type: 'sun-collected'; id: EntityId; value: number; x: number; y: number }
  | { type: 'sun-expired'; id: EntityId }
  | { type: 'projectile-fired'; id: EntityId; from: EntityId; row: number; x: number }
  | { type: 'projectile-hit'; id: EntityId; zombie: EntityId; damage: number; row: number; x: number }
  | { type: 'projectile-expired'; id: EntityId }
  | { type: 'zombie-spawned'; id: EntityId; zid: ZombieId; row: number; wave: number }
  | { type: 'zombie-bite'; id: EntityId; plant: EntityId; damage: number }
  | { type: 'zombie-damaged'; id: EntityId; amount: number; by: 'projectile' | 'guard' }
  | { type: 'zombie-defeated'; id: EntityId; zid: ZombieId; row: number; x: number; by: 'projectile' | 'guard' }
  | { type: 'entity-removed'; kind: 'plant' | 'zombie'; id: EntityId }
  | { type: 'guard-triggered'; row: number }
  | { type: 'guard-finished'; row: number }
  | { type: 'wave-warning'; wave: number; total: number; in: number }
  | { type: 'wave-started'; wave: number; total: number; big: boolean }
  | { type: 'wave-completed'; wave: number; total: number }
  | { type: 'stage-won' }
  | { type: 'stage-lost'; row: number }
  | { type: 'paused'; paused: boolean }
  | { type: 'ability'; id: EntityId; plant: PlantId; kind: 'attack' | 'heal' | 'ultimate' };

export type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;
