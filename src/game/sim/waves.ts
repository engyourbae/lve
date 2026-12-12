import type { PlantId } from '../data/plants';
import type { ZombieId } from '../data/zombies';

export interface SpawnSpec {
  zid: ZombieId;
  count: number;
  /** Lajur tetap; jika kosong dipilih acak (RNG berbiji) saat spawn. */
  row?: number;
  /** Jeda antar spawn (detik). */
  gap: number;
}
export interface WaveDef { at: number; big?: boolean; spawns: readonly SpawnSpec[] }

export interface SimMapDef {
  id: string;
  name: string;
  loadout: readonly PlantId[];
  /** Gelombang minimal agar tanaman bisa ditanam. */
  unlock?: Partial<Record<PlantId, number>>;
  startSun: number;
  /** Sun dari langit (lingkungan malam akan mematikannya di Stage 06). */
  skySun: boolean;
  waves: readonly WaveDef[];
  /**
   * Mode tanpa akhir (Survival): gelombang ke-n (mulai 1) dibangkitkan fungsi murni ini, sehingga `waves` boleh kosong.
   * Simulasi memanggilnya sedikit di depan gelombang yang sedang berjalan dan tidak pernah menang.
   */
  endless?: (wave: number) => WaveDef;
  /**
   * Batas aman jumlah zombie hidup bersamaan (FPS di HP). Bila tercapai, spawn berikutnya DITUNDA (urutan tetap)
   * sampai ada yang mati, bukan dibuang. Tanpa nilai = tidak dibatasi (kampanye).
   */
  maxAlive?: number;
}

export interface ScheduledSpawn { t: number; wave: number; zid: ZombieId; row: number | null }
export interface WaveStart { wave: number; at: number; big: boolean }
export interface Schedule { spawns: ScheduledSpawn[]; starts: WaveStart[]; perWave: number[] }

/** Lead time peringatan sebelum gelombang besar (detik). */
export const WARNING_LEAD = 3;

/** Daftar spawn satu gelombang (belum diurutkan lintas gelombang). */
function waveSpawns(w: WaveDef, wave: number): ScheduledSpawn[] {
  const out: ScheduledSpawn[] = [];
  let t = w.at;
  for (const s of w.spawns) {
    for (let i = 0; i < s.count; i++) {
      out.push({ t, wave, zid: s.zid, row: s.row ?? null });
      t += s.gap;
    }
  }
  return out;
}

/** Kompilasi definisi gelombang → daftar spawn terurut. Murni & deterministik. */
export function compileSchedule(map: SimMapDef): Schedule {
  const spawns: ScheduledSpawn[] = [];
  const starts: WaveStart[] = [];
  const perWave: number[] = [];
  map.waves.forEach((w, wi) => {
    const wave = wi + 1;
    starts.push({ wave, at: w.at, big: !!w.big });
    const sp = waveSpawns(w, wave);
    spawns.push(...sp);
    perWave.push(sp.length);
  });
  // urutan stabil: waktu naik, lalu urutan definisi
  const order = spawns.map((s, i) => ({ s, i })).sort((a, b) => a.s.t - b.s.t || a.i - b.i);
  return { spawns: order.map((o) => o.s), starts, perWave };
}

/**
 * Tambahkan satu gelombang di belakang jadwal (mode tanpa akhir). Spawn lama sebelum indeks `consumed` sudah dipakai
 * dan tidak disentuh; sisanya digabung ulang dengan urutan stabil (waktu naik, lalu urutan lama sebelum baru).
 */
export function appendWave(schedule: Schedule, w: WaveDef, consumed: number): void {
  const wave = schedule.starts.length + 1;
  schedule.starts.push({ wave, at: w.at, big: !!w.big });
  const fresh = waveSpawns(w, wave);
  schedule.perWave.push(fresh.length);
  const tail = [...schedule.spawns.splice(consumed), ...fresh].map((s, i) => ({ s, i }));
  tail.sort((a, b) => a.s.t - b.s.t || a.i - b.i);
  for (const o of tail) schedule.spawns.push(o.s);
}

/** Validasi struktur jadwal (melempar jika salah). */
export function validateMap(map: SimMapDef, rows: number): void {
  if (map.waves.length === 0 && !map.endless) throw new Error(`${map.id}: tidak ada gelombang`);
  let prev = -Infinity;
  for (const [i, w] of map.waves.entries()) {
    if (!(w.at > prev)) throw new Error(`${map.id}: gelombang ${i + 1} harus dimulai setelah gelombang sebelumnya`);
    prev = w.at;
    if (w.spawns.length === 0) throw new Error(`${map.id}: gelombang ${i + 1} kosong`);
    for (const s of w.spawns) {
      if (!(s.count >= 1) || !(s.gap >= 0)) throw new Error(`${map.id}: spawn tidak valid di gelombang ${i + 1}`);
      if (s.row !== undefined && (!Number.isInteger(s.row) || s.row < 0 || s.row >= rows)) throw new Error(`${map.id}: lajur di luar batas`);
    }
  }
  if (map.loadout.length === 0) throw new Error(`${map.id}: loadout kosong`);
}
