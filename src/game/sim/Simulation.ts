import { PLANT_COMBAT_BY_ID, SIM, ZOMBIE_COMBAT_BY_ID, plantCooldown, plantCost, validateCombatData } from '../data/combat';
import type { PlantBehavior } from '../data/combat';
import type { PlantId } from '../data/plants';
import { NO_EFFECTS, PLANT_TAGS, puddleCells, tagFactor, type EnvEffects } from '../data/envEffects';
import { Grid } from './grid';
import { Rng } from './rng';
import type {
  EntityId, GameEvent, GuardEntity, PlaceResult, PlantEntity, ProjectileEntity, RemoveResult,
  SimStatus, SunEntity, SunSource, ZombieEntity
} from './types';
import { WARNING_LEAD, appendWave, compileSchedule, validateMap, type Schedule, type SimMapDef } from './waves';

export interface SimConfig { map: SimMapDef; seed: number; /** Efek lingkungan (data). Tanpa ini = tanpa efek. */ fx?: EnvEffects; envId?: string }
/** Mode tanpa akhir: berapa gelombang di depan yang selalu sudah terjadwal. */
const ENDLESS_LOOKAHEAD = 3;

export interface SimStats { zombiesDefeated: number; sunCollected: number; plantsPlaced: number; plantsLost: number }

type Listener = (e: GameEvent) => void;

/**
 * Inti aturan permainan. TIDAK mengenal Phaser/DOM: seluruh keadaan ada di sini, maju lewat `step(dt)`,
 * dan perubahan dilaporkan sebagai `GameEvent`. Deterministik untuk (map, seed, urutan perintah).
 */
export class Simulation {
  readonly grid = new Grid(SIM.rows, SIM.cols);
  readonly map: SimMapDef;
  readonly seed: number;
  readonly fx: EnvEffects;
  /** Petak bergenangan (row*cols+col). */
  readonly puddleSet: ReadonlySet<number>;
  private rng: Rng;

  status: SimStatus = 'running';
  paused = false;
  time = 0;
  tick = 0;
  sun: number;
  readonly stats: SimStats = { zombiesDefeated: 0, sunCollected: 0, plantsPlaced: 0, plantsLost: 0 };

  readonly plants = new Map<EntityId, PlantEntity>();
  readonly zombies = new Map<EntityId, ZombieEntity>();
  readonly projectiles = new Map<EntityId, ProjectileEntity>();
  readonly suns = new Map<EntityId, SunEntity>();
  readonly guards: GuardEntity[];
  private cooldowns = new Map<PlantId, number>();

  private nextId = 1;
  private schedule: Schedule;
  private spawnIdx = 0;
  private waveStarted = 0;
  private waveSpawned: number[];
  private waveAlive: number[];
  private waveDone: boolean[];
  private doneCount = 0;
  private pendingFrom = 0;
  private warned: boolean[];
  private skyTimer = SIM.skyFirstAt;
  private listeners = new Set<Listener>();
  private disposed = false;

  constructor(cfg: SimConfig) {
    validateCombatData();
    validateMap(cfg.map, SIM.rows);
    for (const id of cfg.map.loadout) if (!PLANT_COMBAT_BY_ID.has(id)) throw new Error(`Loadout berisi tanaman tanpa perilaku: ${id}`);
    this.map = cfg.map; this.seed = cfg.seed >>> 0;
    this.fx = cfg.fx ?? NO_EFFECTS;
    this.puddleSet = new Set(puddleCells(cfg.envId ?? 'env', this.fx.puddles, SIM.rows, SIM.cols).map(([r, c]) => r * SIM.cols + c));
    this.rng = new Rng(this.seed);
    this.sun = cfg.map.startSun + (cfg.fx?.startSunBonus ?? 0);
    this.schedule = compileSchedule(cfg.map);
    const n = this.schedule.starts.length;
    this.waveSpawned = new Array<number>(n).fill(0);
    this.waveAlive = new Array<number>(n).fill(0);
    this.waveDone = new Array<boolean>(n).fill(false);
    this.warned = new Array<boolean>(n).fill(false);
    this.guards = Array.from({ length: SIM.rows }, (_, row) => ({ row, state: 'ready' as const, x: -0.2 }));
    for (const id of cfg.map.loadout) this.cooldowns.set(id, 0);
  }

  // ===== Berlangganan =====
  on(fn: Listener): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private emit(e: GameEvent): void { for (const fn of [...this.listeners]) fn(e); }

  /** Bersihkan semua entitas & pendengar. Setelah ini instance tidak dipakai lagi. */
  dispose(): void {
    this.disposed = true;
    this.listeners.clear();
    this.plants.clear(); this.zombies.clear(); this.projectiles.clear(); this.suns.clear(); this.grid.clear();
  }

  // ===== Kueri =====
  /** Mode tanpa akhir (Survival): tidak ada kemenangan dan jumlah gelombang tak terbatas. */
  get endless(): boolean { return !!this.map.endless; }
  /** Jumlah gelombang pada level; 0 pada mode tanpa akhir (tidak ada total). */
  get totalWaves(): number { return this.map.endless ? 0 : this.map.waves.length; }
  get wavesStarted(): number { return this.waveStarted; }
  get wavesCompleted(): number { return this.doneCount; }
  get guardsReady(): number { return this.guards.filter((g) => g.state === 'ready').length; }
  cooldownLeft(p: PlantId): number { return this.cooldowns.get(p) ?? 0; }
  inLoadout(p: PlantId): boolean { return this.map.loadout.includes(p); }
  /** Biaya efektif setelah efek lingkungan (mis. jamur lebih murah di malam hari). */
  costOf(p: PlantId): number { return Math.max(1, Math.round(plantCost(p) * tagFactor(this.fx, p, 'cost'))); }
  canAfford(p: PlantId): boolean { return this.sun >= this.costOf(p); }
  hasPuddle(row: number, col: number): boolean { return this.puddleSet.has(row * SIM.cols + col); }

  /** Jangkauan bidik tanaman (petak di depan) di bawah kabut: dasar + bonus penerangan dari tanaman `light` di sekitarnya. */
  sightOf(p: PlantEntity): number {
    const fog = this.fx.fog;
    if (!fog) return Infinity;
    let lit = false;
    for (const o of this.plants.values()) {
      if (o.life !== 'alive' || !PLANT_TAGS[o.plant].includes('light')) continue;
      if (Math.abs(o.row - p.row) <= fog.lightRadius && Math.abs(o.col - p.col) <= fog.lightRadius) { lit = true; break; }
    }
    return fog.sight + (lit ? fog.lightBonus : 0);
  }

  /** Zombie tampak samar karena kabut: jauh dari rumah dan tidak ada tanaman sejalur yang jangkauannya mencakup dia. */
  isFogged(z: ZombieEntity): boolean {
    const fog = this.fx.fog;
    if (!fog || z.life !== 'alive' || z.x <= fog.nearX) return false;
    for (const p of this.plants.values()) if (p.life === 'alive' && p.row === z.row && z.x <= p.col + 0.5 + this.sightOf(p)) return false;
    return true;
  }

  /** Lajur tempat zombie sedang memakan tanaman (untuk denyut peringatan di view). */
  lanesUnderAttack(): boolean[] {
    const t = new Array<boolean>(SIM.rows).fill(false);
    for (const z of this.zombies.values()) if (z.life === 'alive' && z.eating !== null) t[z.row] = true;
    return t;
  }

  /** Tingkat ancaman per lajur: 0 aman, 1 zombie terlihat, 2 dekat rumah / pengaman habis. */
  laneThreats(): number[] {
    const t = new Array<number>(SIM.rows).fill(0);
    for (const z of this.zombies.values()) {
      if (z.life !== 'alive' || z.x > SIM.targetableX) continue;
      const lvl = z.x <= 3.5 || this.guards[z.row]?.state === 'spent' ? 2 : 1;
      t[z.row] = Math.max(t[z.row] ?? 0, lvl);
    }
    return t;
  }

  // ===== Perintah =====
  place(plant: PlantId, row: number, col: number): PlaceResult {
    const fail = (reason: Extract<PlaceResult, { ok: false }>['reason']): PlaceResult => {
      this.emit({ type: 'placement-rejected', plant, row, col, reason });
      return { ok: false, reason };
    };
    if (this.status !== 'running') return fail('not-running');
    if (this.paused) return fail('paused');
    if (!this.inLoadout(plant) || this.waveStarted < (this.map.unlock?.[plant] ?? 0)) return fail('not-available');
    if (!this.grid.inBounds(row, col)) return fail('out-of-bounds');
    if (!this.grid.isEmpty(row, col)) return fail('occupied');
    if (this.cooldownLeft(plant) > 0) return fail('cooldown');
    const cost = this.costOf(plant);
    if (this.sun < cost) return fail('insufficient-sun');

    const def = PLANT_COMBAT_BY_ID.get(plant)!;
    const id = this.nextId++;
    const timer = def.kind === 'producer' ? def.firstAfter : def.kind === 'shooter' ? def.arm : def.kind === 'wall' ? 0 : def.interval;
    this.plants.set(id, { id, plant, row, col, hp: def.hp, maxHp: def.hp, life: 'alive', dyingLeft: 0, timer, placedAt: this.time, ultTimer: def.kind === 'strike' && def.ult ? def.ult.every : undefined });
    this.grid.occupy(row, col, id);
    this.sun -= cost;
    this.cooldowns.set(plant, plantCooldown(plant));
    this.stats.plantsPlaced++;
    this.emit({ type: 'resource-changed', sun: this.sun, delta: -cost, reason: 'place' });
    this.emit({ type: 'plant-placed', id, plant, row, col, cost });
    return { ok: true, id, cost };
  }

  /** Cabut tanaman: kembalikan `refundRatio` × biaya (dibulatkan ke bawah). Cooldown kartu tidak diubah. */
  remove(row: number, col: number): RemoveResult {
    if (this.status !== 'running') return { ok: false, reason: 'not-running' };
    if (this.paused) return { ok: false, reason: 'paused' };
    if (!this.grid.inBounds(row, col)) return { ok: false, reason: 'out-of-bounds' };
    const id = this.grid.get(row, col);
    const p = id === undefined ? undefined : this.plants.get(id);
    if (!p || p.life !== 'alive') return { ok: false, reason: 'empty' };
    const refund = Math.floor(plantCost(p.plant) * SIM.refundRatio);
    this.grid.release(row, col, p.id);
    this.plants.delete(p.id);
    this.addSun(refund, 'refund');
    this.emit({ type: 'plant-removed', id: p.id, plant: p.plant, row, col, refund });
    return { ok: true, refund };
  }

  collectSun(id: EntityId): number {
    if (this.status !== 'running' || this.paused) return 0;
    const s = this.suns.get(id);
    if (!s) return 0;
    this.suns.delete(id);
    this.stats.sunCollected += s.value;
    this.emit({ type: 'sun-collected', id, value: s.value, x: s.x, y: s.y });
    this.addSun(s.value, 'collect');
    return s.value;
  }

  collectAllSun(): number {
    let total = 0;
    for (const id of [...this.suns.keys()]) total += this.collectSun(id);
    return total;
  }

  setPaused(paused: boolean): void {
    if (this.status !== 'running' || this.paused === paused) return;
    this.paused = paused;
    this.emit({ type: 'paused', paused });
  }

  private addSun(delta: number, reason: 'collect' | 'refund' | 'start'): void {
    const before = this.sun;
    this.sun = Math.min(SIM.maxSun, this.sun + delta);
    this.emit({ type: 'resource-changed', sun: this.sun, delta: this.sun - before, reason });
  }

  // ===== Langkah simulasi =====
  step(dt: number = SIM.step): void {
    if (this.disposed || this.status !== 'running' || this.paused || !(dt > 0)) return;
    this.time += dt; this.tick++;

    for (const [k, v] of this.cooldowns) if (v > 0) this.cooldowns.set(k, Math.max(0, v - dt));

    this.updateSky(dt);
    this.updateWaves();
    this.updatePlants(dt);
    this.updateProjectiles(dt);
    this.updateZombies(dt);
    this.updateGuards(dt);
    if (this.status !== 'running') return;
    this.updateSuns(dt);
    this.cleanup(dt);
    this.checkWaveCompletion();
  }

  private updateSky(dt: number): void {
    this.skyTimer -= dt;
    if (this.skyTimer > 0) return;
    this.skyTimer += this.rng.range(SIM.skyEvery[0], SIM.skyEvery[1]) * (this.fx.skyEvery ?? 1);
    if (!this.map.skySun || this.fx.skyEvery === null) return;
    const x = this.rng.range(0.5, SIM.cols - 0.5);
    const toY = this.rng.range(0.3, SIM.rows - 0.4);
    this.spawnSun('sky', x, -0.9, toY, SIM.sunValue, SIM.skyFallTime);
  }

  private spawnSun(source: SunSource, x: number, fromY: number, toY: number, value: number, fall: number): void {
    const id = this.nextId++;
    this.suns.set(id, { id, source, value, x, y: fromY, fromY, toY, fall, age: 0, life: SIM.sunGroundLife });
    this.emit({ type: 'sun-spawned', id, source, row: Math.max(0, Math.min(SIM.rows - 1, Math.floor(toY))) });
  }

  /** Mode tanpa akhir: pastikan beberapa gelombang di depan sudah terjadwal (peringatan gelombang besar tetap tepat waktu). */
  private extendEndless(): void {
    const gen = this.map.endless;
    if (!gen) return;
    // buang spawn yang sudah dipakai agar jadwal tidak tumbuh tanpa batas pada sesi panjang
    if (this.spawnIdx > 256) { this.schedule.spawns.splice(0, this.spawnIdx); this.spawnIdx = 0; }
    while (this.schedule.starts.length < this.waveStarted + ENDLESS_LOOKAHEAD) {
      const n = this.schedule.starts.length + 1;
      const w = gen(n);
      appendWave(this.schedule, w, this.spawnIdx);
      this.waveSpawned.push(0); this.waveAlive.push(0); this.waveDone.push(false); this.warned.push(false);
    }
  }

  private updateWaves(): void {
    this.extendEndless();
    const { starts, spawns } = this.schedule;
    for (const w of starts) {
      const i = w.wave - 1;
      if (w.big && !this.warned[i] && this.time >= w.at - WARNING_LEAD) {
        this.warned[i] = true;
        this.emit({ type: 'wave-warning', wave: w.wave, total: this.totalWaves, in: WARNING_LEAD });
      }
      if (w.wave > this.waveStarted && this.time >= w.at) {
        this.waveStarted = w.wave;
        this.emit({ type: 'wave-started', wave: w.wave, total: this.totalWaves, big: w.big });
      }
    }
    const cap = this.map.maxAlive;
    while (this.spawnIdx < spawns.length && spawns[this.spawnIdx]!.t <= this.time) {
      if (cap !== undefined) { let alive = 0; for (const z of this.zombies.values()) if (z.life === 'alive') alive++; if (alive >= cap) break; }
      const s = spawns[this.spawnIdx++]!;
      const def = ZOMBIE_COMBAT_BY_ID.get(s.zid);
      if (!def) throw new Error(`Zombie tanpa data tempur: ${s.zid}`);
      const row = s.row ?? this.rng.int(SIM.rows);
      const id = this.nextId++;
      this.zombies.set(id, { id, zid: s.zid, row, x: SIM.spawnX, hp: def.hp, maxHp: def.hp, life: 'alive', dyingLeft: 0, eating: null, biteTimer: 0, wave: s.wave });
      this.initZombie(this.zombies.get(id)!);
      this.waveSpawned[s.wave - 1]!++; this.waveAlive[s.wave - 1]!++;
      this.emit({ type: 'zombie-spawned', id, zid: s.zid, row, wave: s.wave });
    }
  }

  private initZombie(z: ZombieEntity): void {
    const a = ZOMBIE_COMBAT_BY_ID.get(z.zid)!.ability;
    if (a?.kind === 'shield' || a?.kind === 'armor') z.guardHp = a.hp;
    if (a?.kind === 'summon' || a?.kind === 'slam' || a?.kind === 'ranged') z.cd = a.every;
  }

  /** Kemampuan berbasis waktu/posisi. */
  private useAbility(z: ZombieEntity, dt: number): void {
    const a = ZOMBIE_COMBAT_BY_ID.get(z.zid)!.ability;
    if (!a || z.x > SIM.targetableX) return;
    if (a.kind === 'switch' && !z.uses && z.x <= a.atX) {
      z.uses = 1;
      const up = z.row === SIM.rows - 1 || (z.row > 0 && this.rng.int(2) === 0);
      z.row += up ? -1 : 1; z.eating = null;
      return;
    }
    if (a.kind !== 'summon' && a.kind !== 'slam' && a.kind !== 'ranged') return;
    z.cd = Math.max(0, (z.cd ?? a.every) - dt);
    if (z.cd > 0) return;
    if (a.kind === 'summon') {
      if ((z.uses ?? 0) >= a.max) return;
      const def = ZOMBIE_COMBAT_BY_ID.get(a.zid)!;
      const id = this.nextId++;
      const c: ZombieEntity = { id, zid: a.zid, row: z.row, x: Math.min(SIM.spawnX, z.x + 0.8), hp: def.hp, maxHp: def.hp, life: 'alive', dyingLeft: 0, eating: null, biteTimer: 0, wave: z.wave };
      this.zombies.set(id, c);
      this.waveAlive[z.wave - 1]!++;
      z.uses = (z.uses ?? 0) + 1; z.cd = a.every;
      this.emit({ type: 'zombie-spawned', id, zid: a.zid, row: z.row, wave: z.wave });
      return;
    }
    const reach = a.kind === 'ranged' ? a.range : 1;
    const target = [...this.plants.values()]
      .filter((p) => p.life === 'alive' && p.row === z.row && p.col <= z.x && z.x - (p.col + 1) <= reach)
      .sort((m, n) => n.col - m.col)[0];
    if (!target) return;
    z.cd = a.every;
    if (a.kind === 'slam') z.stun = a.stun;
    this.emit({ type: 'zombie-bite', id: z.id, plant: target.id, damage: a.damage });
    this.damagePlant(target, a.damage, z.id);
  }

  private hasTarget(p: PlantEntity, sight = Infinity): boolean {
    for (const z of this.zombies.values()) if (z.life === 'alive' && z.row === p.row && z.x > p.col + 0.5 && z.x <= SIM.targetableX && z.x <= p.col + 0.5 + sight) return true;
    return false;
  }

  private updatePlants(dt: number): void {
    for (const p of [...this.plants.values()]) {
      if (p.life !== 'alive') continue;
      const def = PLANT_COMBAT_BY_ID.get(p.plant)!;
      if (def.kind === 'producer') {
        p.timer -= dt;
        if (p.timer <= 0) {
          p.timer += def.every;
          this.spawnSun('plant', p.col + 0.5 + this.rng.range(-0.25, 0.25), p.row + 0.15, p.row + 0.72, def.value, SIM.plantSunPopTime);
        }
      } else if (def.kind === 'shooter') {
        p.timer = Math.max(0, p.timer - dt);
        if (p.timer <= 0 && this.hasTarget(p, this.sightOf(p))) {
          p.timer = def.interval;
          const id = this.nextId++;
          const x = p.col + 0.8;
          this.projectiles.set(id, { id, row: p.row, x, speed: def.projectileSpeed, damage: def.damage * tagFactor(this.fx, p.plant, 'damage'), from: p.id });
          this.emit({ type: 'projectile-fired', id, from: p.id, row: p.row, x });
        }
      } else if (def.kind === 'heal') {
        p.timer = Math.max(0, p.timer - dt);
        if (p.timer > 0) continue;
        const hurt = [...this.plants.values()].filter((o) => o.life === 'alive' && o.hp < o.maxHp && Math.abs(o.row - p.row) <= 1 && Math.abs(o.col - p.col) <= 1);
        if (!hurt.length) continue;
        for (const o of hurt) o.hp = Math.min(o.maxHp, o.hp + def.amount);
        p.timer = def.interval;
        this.emit({ type: 'ability', id: p.id, plant: p.plant, kind: 'heal' });
      } else if (def.kind === 'strike') {
        this.strike(p, def, dt);
      }
    }
  }

  private strike(p: PlantEntity, def: Extract<PlantBehavior, { kind: 'strike' }>, dt: number): void {
    const seen = () => [...this.zombies.values()].filter((z) => z.life === 'alive' && z.x <= SIM.targetableX);
    if (def.ult) {
      p.ultTimer = Math.max(0, (p.ultTimer ?? def.ult.every) - dt);
      const all = seen();
      if (p.ultTimer <= 0 && all.length >= def.ult.minTargets) {
        p.ultTimer = def.ult.every;
        this.emit({ type: 'ability', id: p.id, plant: p.plant, kind: 'ultimate' });
        for (const z of all) this.damageZombie(z, def.ult.damage, 'projectile', true);
      }
    }
    p.timer = Math.max(0, p.timer - dt);
    if (p.timer > 0) return;
    const reach = Math.min(def.range, this.sightOf(p));
    const ahead = seen().filter((z) => z.row === p.row && z.x >= p.col && z.x <= p.col + 0.5 + reach).sort((a, b) => a.x - b.x);
    const first = ahead[0];
    if (!first) return;
    const hits = def.radius ? seen().filter((z) => z.row === first.row && Math.abs(z.x - first.x) <= def.radius!) : ahead.slice(0, def.chain ?? 1);
    p.timer = def.interval;
    this.emit({ type: 'ability', id: p.id, plant: p.plant, kind: 'attack' });
    for (const z of hits) {
      if (def.slow) { z.slow = Math.min(def.slow, z.slowLeft ? z.slow ?? 1 : 1); z.slowLeft = Math.max(z.slowLeft ?? 0, def.slowTime ?? 0); }
      this.damageZombie(z, def.damage * tagFactor(this.fx, p.plant, 'damage'), 'projectile', true);
    }
  }

  private updateProjectiles(dt: number): void {
    for (const pr of [...this.projectiles.values()]) {
      const prev = pr.x;
      pr.x += pr.speed * dt;
      let hit: ZombieEntity | null = null;
      for (const z of this.zombies.values()) {
        if (z.life !== 'alive' || z.row !== pr.row || z.x > SIM.targetableX) continue;
        if (pr.x >= z.x - SIM.zombieHalfWidth && prev <= z.x + SIM.zombieHalfWidth && (!hit || z.x < hit.x)) hit = z;
      }
      if (hit) {
        this.projectiles.delete(pr.id);
        this.emit({ type: 'projectile-hit', id: pr.id, zombie: hit.id, damage: pr.damage, row: pr.row, x: pr.x });
        this.damageZombie(hit, pr.damage, 'projectile');
      } else if (pr.x > SIM.cols + 0.3) {
        this.projectiles.delete(pr.id);
        this.emit({ type: 'projectile-expired', id: pr.id });
      }
    }
  }

  private damageZombie(z: ZombieEntity, amount: number, by: 'projectile' | 'guard', area = false): void {
    if (z.life !== 'alive') return;
    const def = ZOMBIE_COMBAT_BY_ID.get(z.zid)!;
    const a = def.ability;
    if (by !== 'guard') {
      if (area) amount *= def.areaMult ?? 1;
      if (a?.kind === 'slam' && z.stun) amount *= a.openMult;
      // perisai hanya menahan tembakan lurus; armor menahan semuanya
      if (z.guardHp && (a?.kind === 'armor' || !area)) {
        const blocked = Math.min(z.guardHp, amount);
        z.guardHp -= blocked; amount -= blocked;
      }
    }
    const dealt = Math.min(amount, z.hp);
    z.hp -= dealt;
    this.emit({ type: 'zombie-damaged', id: z.id, amount: dealt, by });
    if (z.hp <= 0) {
      z.hp = 0; z.life = 'dying'; z.dyingLeft = SIM.dyingTime; z.eating = null;
      this.waveAlive[z.wave - 1]!--;
      this.stats.zombiesDefeated++;
      this.emit({ type: 'zombie-defeated', id: z.id, zid: z.zid, row: z.row, x: z.x, by });
    }
  }

  private damagePlant(p: PlantEntity, amount: number, by: EntityId): void {
    if (p.life !== 'alive') return;
    p.hp -= amount;
    this.emit({ type: 'plant-damaged', id: p.id, amount, by });
    if (p.hp <= 0) {
      p.hp = 0; p.life = 'dying'; p.dyingLeft = SIM.dyingTime;
      this.grid.release(p.row, p.col, p.id);
      this.stats.plantsLost++;
      this.emit({ type: 'plant-died', id: p.id, plant: p.plant, row: p.row, col: p.col });
    }
  }

  private updateZombies(dt: number): void {
    for (const z of [...this.zombies.values()]) {
      if (z.life !== 'alive') continue;
      const def = ZOMBIE_COMBAT_BY_ID.get(z.zid)!;
      if (z.slowLeft) z.slowLeft = Math.max(0, z.slowLeft - dt);
      if (z.stun) { z.stun = Math.max(0, z.stun - dt); continue; }
      this.useAbility(z, dt);
      if (z.stun) continue;
      const a = def.ability;
      const rage = a?.kind === 'rage' && z.hp <= z.maxHp * a.below ? a.mult : 1;
      const col = Math.floor(z.x);
      const pid = this.grid.get(z.row, col);
      const plant = pid === undefined ? undefined : this.plants.get(pid);
      if (plant && plant.life === 'alive' && z.x - col <= SIM.biteReach) {
        if (a?.kind === 'burrow' && !z.uses) {
          z.uses = 1; z.stun = a.stun; z.x = col - 0.05; z.eating = null;
          continue;
        }
        if (z.eating !== plant.id) { z.eating = plant.id; z.biteTimer = def.biteInterval * 0.5; }
        z.biteTimer -= dt;
        while (z.biteTimer <= 0 && plant.life === 'alive') {
          z.biteTimer += def.biteInterval;
          this.emit({ type: 'zombie-bite', id: z.id, plant: plant.id, damage: def.biteDamage * rage });
          this.damagePlant(plant, def.biteDamage * rage, z.id);
        }
      } else {
        z.eating = null;
        const slow = z.slowLeft ? (z.slow ?? 1) ** (def.slowPower ?? 1) : 1;
        const mud = this.fx.puddles > 0 && this.hasPuddle(z.row, Math.max(0, Math.min(SIM.cols - 1, Math.floor(z.x)))) ? this.fx.puddleSlow : 1;
        z.x -= def.speed * dt * slow * mud * rage * this.auraSpeed(z);
      }
      const g = this.guards[z.row]!;
      if (z.x <= SIM.guardTriggerX && g.state === 'ready') {
        g.state = 'rolling'; g.x = -0.2;
        this.emit({ type: 'guard-triggered', row: z.row });
      }
      if (z.x <= SIM.breachX && g.state === 'spent') {
        this.status = 'lost';
        this.emit({ type: 'stage-lost', row: z.row });
        return;
      }
    }
  }

  private auraSpeed(z: ZombieEntity): number {
    for (const o of this.zombies.values()) {
      const a = ZOMBIE_COMBAT_BY_ID.get(o.zid)!.ability;
      if (o !== z && o.life === 'alive' && a?.kind === 'aura' && Math.abs(o.row - z.row) <= 1 && Math.abs(o.x - z.x) <= a.range) return a.speed;
    }
    return 1;
  }

  private updateGuards(dt: number): void {
    for (const g of this.guards) {
      if (g.state !== 'rolling') continue;
      g.x += SIM.guardSpeed * dt;
      for (const z of this.zombies.values()) {
        if (z.life === 'alive' && z.row === g.row && z.x <= g.x + SIM.guardReach) this.damageZombie(z, z.hp, 'guard');
      }
      if (g.x > SIM.cols + 1) { g.state = 'spent'; this.emit({ type: 'guard-finished', row: g.row }); }
    }
  }

  private updateSuns(dt: number): void {
    for (const s of [...this.suns.values()]) {
      s.age += dt;
      s.y = s.fromY + (s.toY - s.fromY) * Math.min(1, s.age / s.fall);
      if (s.age >= s.fall + s.life) { this.suns.delete(s.id); this.emit({ type: 'sun-expired', id: s.id }); }
    }
  }

  private cleanup(dt: number): void {
    for (const p of [...this.plants.values()]) {
      if (p.life !== 'dying') continue;
      p.dyingLeft -= dt;
      if (p.dyingLeft <= 0) { this.plants.delete(p.id); this.emit({ type: 'entity-removed', kind: 'plant', id: p.id }); }
    }
    for (const z of [...this.zombies.values()]) {
      if (z.life !== 'dying') continue;
      z.dyingLeft -= dt;
      if (z.dyingLeft <= 0) { this.zombies.delete(z.id); this.emit({ type: 'entity-removed', kind: 'zombie', id: z.id }); }
    }
  }

  private checkWaveCompletion(): void {
    const n = this.schedule.starts.length;
    while (this.pendingFrom < n && this.waveDone[this.pendingFrom]) this.pendingFrom++;
    for (let i = this.pendingFrom; i < n; i++) {
      if (this.waveDone[i] || this.waveStarted < i + 1) continue;
      if (this.waveSpawned[i] === this.schedule.perWave[i] && this.waveAlive[i] === 0) {
        this.waveDone[i] = true; this.doneCount++;
        this.emit({ type: 'wave-completed', wave: i + 1, total: this.totalWaves });
      }
    }
    if (!this.map.endless && this.waveDone.every(Boolean)) {
      this.status = 'won';
      this.emit({ type: 'stage-won' });
    }
  }

  /**
   * HANYA untuk skenario QA/performa (`?qa=perf`) dan tes: menaruh entitas tanpa biaya/cooldown.
   * Tidak dipakai oleh permainan normal.
   */
  qaAddPlant(plant: PlantId, row: number, col: number): void {
    if (!this.grid.isEmpty(row, col)) return;
    const def = PLANT_COMBAT_BY_ID.get(plant)!;
    const id = this.nextId++;
    this.plants.set(id, { id, plant, row, col, hp: def.hp, maxHp: def.hp, life: 'alive', dyingLeft: 0, timer: def.kind === 'producer' ? def.firstAfter : 0.5, placedAt: this.time, ultTimer: def.kind === 'strike' && def.ult ? def.ult.every : undefined });
    this.grid.occupy(row, col, id);
    this.emit({ type: 'plant-placed', id, plant, row, col, cost: 0 });
  }
  qaAddZombie(zid: ZombieEntity['zid'], row: number, x: number): void {
    const def = ZOMBIE_COMBAT_BY_ID.get(zid)!;
    const id = this.nextId++;
    const wave = Math.max(1, this.waveStarted);
    this.zombies.set(id, { id, zid, row, x, hp: def.hp, maxHp: def.hp, life: 'alive', dyingLeft: 0, eating: null, biteTimer: 0, wave });
    this.initZombie(this.zombies.get(id)!);
    this.emit({ type: 'zombie-spawned', id, zid, row, wave });
  }

  /** Hash keadaan (FNV-1a) untuk uji replay deterministik. */
  stateHash(): string {
    const r = (n: number) => Math.round(n * 1e6);
    const parts = [
      this.tick, this.sun, this.status, this.paused ? 1 : 0, this.rng.state, this.waveStarted,
      ...[...this.plants.values()].flatMap((p) => ['P', p.id, p.plant, p.row, p.col, p.hp, p.life, r(p.timer), r(p.ultTimer ?? 0)]),
      ...[...this.zombies.values()].flatMap((z) => ['Z', z.id, z.zid, z.row, r(z.x), z.hp, z.life, z.eating ?? 0, r(z.slowLeft ?? 0), z.guardHp ?? 0, r(z.cd ?? 0), z.uses ?? 0, r(z.stun ?? 0)]),
      ...[...this.projectiles.values()].flatMap((p) => ['B', p.id, p.row, r(p.x)]),
      ...[...this.suns.values()].flatMap((s) => ['S', s.id, s.value, r(s.x), r(s.y), r(s.age)]),
      ...this.guards.flatMap((g) => ['G', g.state, r(g.x)]),
      ...[...this.cooldowns.entries()].flatMap(([k, v]) => ['C', k, r(v)])
    ].join('|');
    let h = 0x811c9dc5;
    for (let i = 0; i < parts.length; i++) { h ^= parts.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
}
