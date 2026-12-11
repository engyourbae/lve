import type { PlantId } from './plants';
import type { ZombieId } from './zombies';
import type { SimMapDef, WaveDef } from '../sim/waves';
import { STAGES, type StageDef } from './stages';

/**
 * Kampanye bab 1 (Stage 07): level 1-1 … 1-7, masing-masing satu lingkungan Stage 06.
 * Semua data di sini; simulasi tidak tahu soal level (hanya `SimMapDef`).
 */
export interface LevelDef {
  id: string;            // '1-1'
  number: number;        // 1..7
  name: string;
  /** Id StageDef (lingkungan). */
  stageId: string;
  /** Tanaman yang terbuka di level ini (kumulatif) — pemain memilih sebagian sebagai kartu. */
  available: readonly PlantId[];
  /** Tanaman yang baru diperkenalkan di level ini. */
  newPlants: readonly PlantId[];
  newZombies: readonly ZombieId[];
  /** Jumlah kartu maksimum yang boleh dibawa. */
  maxCards: number;
  startSun: number;
  waves: readonly WaveDef[];
  unlock?: Partial<Record<PlantId, number>>;
  /** Komentar Wak We di peta level. */
  wakwe: string;
}

const w = (at: number, spawns: WaveDef['spawns'], big = false): WaveDef => (big ? { at, big: true, spawns } : { at, spawns });
const z = (zid: ZombieId, count: number, gap: number) => ({ zid, count, gap });

const A: readonly PlantId[] = ['suryasprout', 'barabiji'];
const upto = (...extra: PlantId[]): PlantId[] => [...A, ...extra];

export const LEVELS: readonly LevelDef[] = [
  { id: '1-1', number: 1, name: 'Pagi Pertama', stageId: 's1', available: A, newPlants: A, newZombies: ['abdul'], maxCards: 2, startSun: 150,
    wakwe: 'Mulai dari yang gampang, Nak. Tanam SuryaSprout dulu, baru BaraBiji.',
    waves: [w(25, [z('abdul', 1, 0)]), w(60, [z('abdul', 2, 6)]), w(95, [z('abdul', 3, 5)]), w(130, [z('abdul', 3, 4)]), w(170, [z('abdul', 6, 2.5)], true)] },
  { id: '1-2', number: 2, name: 'Sore yang Santai', stageId: 's2', available: upto('pakuperisai'), newPlants: ['pakuperisai'], newZombies: ['udin'], maxCards: 3, startSun: 150,
    wakwe: 'Ada yang lari kencang! PakuPerisai menahan mereka sebentar.',
    waves: [w(22, [z('abdul', 2, 5)]), w(55, [z('abdul', 2, 4), z('udin', 1, 0)]), w(90, [z('abdul', 3, 3), z('udin', 2, 3)]), w(125, [z('abdul', 3, 3), z('udin', 2, 3)]), w(165, [z('abdul', 4, 2.5), z('udin', 3, 2.5)]), w(205, [z('abdul', 5, 2), z('udin', 4, 2)], true)] },
  { id: '1-3', number: 3, name: 'Tanah Basah', stageId: 's3', available: upto('pakuperisai', 'embunmadu'), newPlants: ['embunmadu'], newZombies: ['budi'], maxCards: 4, startSun: 150,
    wakwe: 'Genangan bikin zombie lambat. EmbunMadu memperlambat mereka lebih jauh lagi.',
    waves: [w(22, [z('abdul', 2, 5)]), w(55, [z('abdul', 2, 4), z('udin', 1, 0)]), w(90, [z('abdul', 3, 3), z('budi', 1, 3)]), w(125, [z('udin', 3, 3), z('budi', 1, 3)]), w(165, [z('abdul', 3, 2.5), z('budi', 2, 3), z('udin', 2, 2.5)]), w(205, [z('abdul', 4, 2), z('budi', 3, 2.5), z('udin', 3, 2)], true)] },
  { id: '1-4', number: 4, name: 'Malam Berkunang', stageId: 's4', available: upto('pakuperisai', 'embunmadu', 'kabutmelati', 'akarjerat'), newPlants: ['kabutmelati', 'akarjerat'], newZombies: ['joko'], maxCards: 5, startSun: 175,
    wakwe: 'Malam begini Sun jarang turun. Jamur justru lebih murah dan galak!',
    waves: [w(25, [z('abdul', 2, 5)]), w(60, [z('abdul', 3, 4), z('udin', 1, 0)]), w(95, [z('abdul', 3, 3), z('budi', 1, 3)]), w(130, [z('joko', 1, 0), z('abdul', 2, 3)]), w(170, [z('abdul', 3, 2.5), z('udin', 2, 2.5), z('joko', 1, 3)]), w(210, [z('budi', 2, 3), z('joko', 1, 3), z('abdul', 3, 2)]), w(255, [z('abdul', 4, 2), z('budi', 2, 3), z('joko', 2, 4)], true)] },
  { id: '1-5', number: 5, name: 'Kabut Pagi', stageId: 's5', available: upto('pakuperisai', 'embunmadu', 'kabutmelati', 'akarjerat', 'petirpandan'), newPlants: ['petirpandan'], newZombies: ['siti', 'roni'], maxCards: 6, startSun: 175,
    wakwe: 'Kabut menyembunyikan musuh. Letakkan penerang dekat penembakmu.',
    waves: [w(25, [z('abdul', 2, 5)]), w(60, [z('abdul', 2, 4), z('udin', 2, 3)]), w(95, [z('abdul', 3, 3), z('roni', 1, 3)]), w(130, [z('budi', 2, 3), z('siti', 1, 3)]), w(170, [z('abdul', 3, 2.5), z('roni', 2, 3), z('joko', 1, 3)]), w(210, [z('siti', 1, 3), z('budi', 2, 3), z('udin', 3, 2.5)]), w(255, [z('abdul', 4, 2), z('roni', 2, 3), z('siti', 2, 3), z('joko', 1, 4)], true)] },
  { id: '1-6', number: 6, name: 'Hujan Deras', stageId: 's6', available: upto('pakuperisai', 'embunmadu', 'kabutmelati', 'akarjerat', 'petirpandan', 'meriamnangka', 'rotanranger'), newPlants: ['meriamnangka', 'rotanranger'], newZombies: ['dedi', 'agus'], maxCards: 7, startSun: 200,
    wakwe: 'Api melemah di bawah hujan, tapi petir makin garang. Awas yang menggali!',
    waves: [w(25, [z('abdul', 2, 5)]), w(60, [z('abdul', 2, 4), z('udin', 2, 3)]), w(95, [z('budi', 2, 3), z('abdul', 2, 3)]), w(130, [z('agus', 1, 3), z('abdul', 3, 3)]), w(170, [z('dedi', 1, 3), z('budi', 2, 3), z('udin', 2, 2.5)]), w(210, [z('joko', 1, 3), z('agus', 1, 3), z('roni', 1, 3), z('abdul', 3, 2.5)]), w(250, [z('dedi', 1, 3), z('siti', 1, 3), z('budi', 2, 3), z('abdul', 4, 2)]), w(295, [z('abdul', 4, 2), z('budi', 2, 3), z('joko', 2, 4), z('agus', 2, 3), z('dedi', 1, 3)], true)] },
  { id: '1-7', number: 7, name: 'Arena Bos Kampung', stageId: 's7', available: upto('pakuperisai', 'embunmadu', 'kabutmelati', 'akarjerat', 'petirpandan', 'meriamnangka', 'rotanranger', 'lutio'), newPlants: ['lutio'], newZombies: ['tono', 'pakrt', 'bangjago', 'boskampung'], maxCards: 8, startSun: 150,
    unlock: { lutio: 3 },
    wakwe: 'Ini dia Bos Kampung. Tanpa Sun langit — jaga SuryaSprout-mu baik-baik!',
    waves: [w(18, [z('abdul', 2, 5)]), w(50, [z('abdul', 2, 4), z('udin', 1, 0)]), w(84, [z('abdul', 3, 3), z('udin', 2, 3)]), w(120, [z('abdul', 3, 2.5), z('udin', 2, 2.5), z('joko', 1, 0)]), w(158, [z('abdul', 4, 2), z('udin', 3, 2), z('joko', 2, 2)], true), w(200, [z('budi', 2, 4), z('siti', 1, 4), z('roni', 1, 0)]), w(240, [z('dedi', 1, 4), z('agus', 1, 4), z('tono', 1, 0)]), w(285, [z('pakrt', 1, 3), z('bangjago', 1, 6), z('boskampung', 1, 0)], true)] }
];

export const LEVEL_BY_ID: ReadonlyMap<string, LevelDef> = new Map(LEVELS.map((l) => [l.id, l]));
export const stageOf = (l: LevelDef): StageDef => STAGES.find((s) => s.id === l.stageId)!;

/** Peta simulasi untuk level + kartu pilihan pemain (dipangkas ke yang terbuka dan ≤ maxCards). */
export function mapFor(level: LevelDef, picked: readonly PlantId[] = defaultLoadout(level)): SimMapDef {
  const ok = picked.filter((p, i) => level.available.includes(p) && picked.indexOf(p) === i).slice(0, level.maxCards);
  return { id: level.id, name: `${level.id} ${level.name}`, loadout: ok, startSun: level.startSun, skySun: true, unlock: level.unlock, waves: level.waves };
}

/** Pilihan awal yang masuk akal: tanaman terbaru lebih dulu hingga penuh, SuryaSprout & BaraBiji selalu ikut. */
export function defaultLoadout(level: LevelDef): PlantId[] {
  const rest = [...level.available].filter((p) => p !== 'suryasprout' && p !== 'barabiji').reverse();
  return (['suryasprout', 'barabiji', ...rest] as PlantId[]).slice(0, level.maxCards);
}

/** Bintang: 1 = menang; 2 = menang dengan ≤ 2 gerobak terpakai; 3 = tanpa gerobak terpakai dan ≤ 3 tanaman hilang. */
export function starsFor(won: boolean, guardsUsed: number, plantsLost: number): 0 | 1 | 2 | 3 {
  if (!won) return 0;
  if (guardsUsed === 0 && plantsLost <= 3) return 3;
  if (guardsUsed <= 2) return 2;
  return 1;
}
