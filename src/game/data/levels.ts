import type { PlantId } from './plants';
import type { ZombieId } from './zombies';
import type { SimMapDef, WaveDef } from '../sim/waves';
import { STAGES, type StageDef } from './stages';

/**
 * Kampanye: bab 1 (Stage 07) level 1-1 … 1-7 dan bab 2 (Stage 08) level 2-1 … 2-7,
 * masing-masing satu lingkungan Stage 06. Urutan global = urutan `LEVELS` (2-1 terbuka setelah 1-7 selesai).
 * Semua data di sini; simulasi tidak tahu soal level (hanya `SimMapDef`).
 */
export interface LevelDef {
  id: string;            // '1-1' (bab-nomor)
  /** Bab kampanye: 1 atau 2. */
  chapter: 1 | 2;
  number: number;        // 1..7 (urutan di dalam bab)
  /** Hanya level semu Survival yang mengisi ini (lihat data/survival.ts); level kampanye tidak. */
  mode?: 'survival' | 'challenge';
  /** Hanya level semu Challenge: id tantangan (data/challenges.ts). */
  challengeId?: string;
  /** Hanya Challenge: false = tanpa Sun dari langit (bawaan true). */
  skySun?: boolean;
  /** Hanya Challenge: kartu sudah ditentukan dan tidak bisa diganti pemain. */
  fixedCards?: boolean;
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

type RawLevel = Omit<LevelDef, 'chapter'>;

const CHAPTER_1: readonly RawLevel[] = [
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

const ALL_PLANTS: readonly PlantId[] = ['suryasprout', 'barabiji', 'pakuperisai', 'embunmadu', 'kabutmelati', 'akarjerat', 'petirpandan', 'meriamnangka', 'rotanranger', 'lutio'];

/** Bab 2 (Stage 08): semua 10 tanaman terbuka, tidak ada tanaman/zombie "baru"; kombinasi lebih rapat, lingkungan disusun ulang. */
const CHAPTER_2: readonly RawLevel[] = [
  { id: '2-1', number: 1, name: 'Malam yang Panjang', stageId: 's4', available: ALL_PLANTS, newPlants: [], newZombies: [], maxCards: 8, startSun: 250,
    wakwe: 'Mereka balik lagi, dan sekarang malam. Jamur dan cahaya jadi andalanmu.',
    waves: [w(20, [z('abdul', 3, 4)]), w(50, [z('abdul', 3, 3), z('udin', 2, 3)]), w(82, [z('budi', 2, 3), z('abdul', 3, 2.5), z('siti', 1, 3)]), w(115, [z('joko', 1, 0), z('udin', 3, 2.5), z('abdul', 3, 2.5)]), w(150, [z('abdul', 4, 2), z('budi', 3, 2.5), z('siti', 1, 3)]), w(185, [z('joko', 2, 4), z('udin', 3, 2), z('budi', 2, 3)]), w(225, [z('abdul', 5, 1.8), z('siti', 2, 3), z('joko', 1, 3)]), w(270, [z('abdul', 6, 1.6), z('budi', 3, 2.2), z('joko', 2, 3.5), z('udin', 3, 2)], true)] },
  { id: '2-2', number: 2, name: 'Hujan Datang Lebih Awal', stageId: 's6', available: ALL_PLANTS, newPlants: [], newZombies: [], maxCards: 8, startSun: 250,
    wakwe: 'Hujan sejak pagi. Api melemah, petir menguat — pilih kartumu dengan teliti.',
    waves: [w(24, [z('abdul', 2, 4)]), w(58, [z('abdul', 3, 3), z('roni', 1, 3)]), w(92, [z('budi', 2, 3), z('abdul', 2, 2.5)]), w(128, [z('agus', 1, 3), z('udin', 2, 2.5), z('abdul', 3, 2.5)]), w(165, [z('dedi', 1, 3), z('roni', 2, 3), z('budi', 2, 3)]), w(203, [z('agus', 2, 3), z('dedi', 2, 3), z('abdul', 4, 2)]), w(243, [z('siti', 2, 3), z('budi', 4, 2.2), z('roni', 3, 2.5), z('abdul', 4, 2), z('joko', 1, 3)]), w(288, [z('abdul', 8, 1.4), z('joko', 3, 3.5), z('dedi', 3, 2.5), z('agus', 3, 2.5), z('udin', 4, 1.8)], true)] },
  { id: '2-3', number: 3, name: 'Sore Berbahaya', stageId: 's2', available: ALL_PLANTS, newPlants: [], newZombies: [], maxCards: 8, startSun: 250,
    wakwe: 'Sore yang tenang cuma tipuan. Kali ini ada yang berlapis baja.',
    waves: [w(24, [z('abdul', 2, 4)]), w(58, [z('abdul', 3, 3), z('udin', 1, 0)]), w(92, [z('budi', 2, 3), z('abdul', 3, 2.5)]), w(128, [z('udin', 2, 2.5), z('roni', 1, 3), z('abdul', 3, 2.5)]), w(165, [z('joko', 1, 0), z('budi', 2, 3), z('siti', 1, 3)]), w(203, [z('tono', 1, 0), z('abdul', 3, 2), z('udin', 3, 2)]), w(243, [z('bangjago', 1, 0), z('abdul', 5, 1.8), z('roni', 3, 2.5), z('joko', 1, 3)]), w(288, [z('abdul', 8, 1.4), z('tono', 2, 4), z('bangjago', 2, 5), z('siti', 2, 3), z('udin', 4, 1.8)], true)] },
  { id: '2-4', number: 4, name: 'Kabut Tebal', stageId: 's5', available: ALL_PLANTS, newPlants: [], newZombies: [], maxCards: 8, startSun: 250,
    wakwe: 'Kabut tebal, dan Tono si berbaju besi ikut datang. Penerang dulu, baru penembak.',
    waves: [w(20, [z('abdul', 3, 4), z('udin', 2, 3)]), w(50, [z('roni', 2, 3), z('abdul', 3, 2.5)]), w(82, [z('budi', 2, 3), z('siti', 1, 3), z('abdul', 3, 2.5)]), w(115, [z('agus', 2, 3), z('dedi', 1, 3), z('udin', 3, 2.5)]), w(150, [z('joko', 1, 0), z('roni', 2, 3), z('abdul', 4, 2)]), w(188, [z('tono', 1, 0), z('budi', 3, 2.5), z('siti', 1, 3)]), w(228, [z('bangjago', 1, 0), z('agus', 2, 3), z('dedi', 2, 3), z('abdul', 4, 2)]), w(272, [z('tono', 1, 0), z('abdul', 6, 1.6), z('joko', 2, 4), z('roni', 3, 2.5), z('siti', 2, 3)], true)] },
  { id: '2-5', number: 5, name: 'Tanah Licin', stageId: 's3', available: ALL_PLANTS, newPlants: [], newZombies: [], maxCards: 8, startSun: 250,
    wakwe: 'Genangan ada di mana-mana dan zombie datang berbondong-bondong.',
    waves: [w(24, [z('abdul', 2, 4), z('udin', 1, 0)]), w(58, [z('udin', 2, 2.5), z('budi', 2, 3)]), w(92, [z('abdul', 3, 2.5), z('roni', 1, 3), z('siti', 1, 3)]), w(128, [z('dedi', 1, 3), z('agus', 2, 3), z('abdul', 3, 2.5)]), w(165, [z('joko', 1, 0), z('budi', 3, 2.5), z('udin', 3, 2)]), w(203, [z('tono', 1, 0), z('abdul', 4, 2)]), w(243, [z('siti', 2, 3), z('dedi', 3, 2.5), z('roni', 3, 2.5), z('abdul', 5, 1.8)]), w(288, [z('abdul', 8, 1.4), z('udin', 5, 1.6), z('budi', 4, 2), z('joko', 3, 3.5), z('bangjago', 2, 5)], true)] },
  { id: '2-6', number: 6, name: 'Siang Terik, Pak RT Datang', stageId: 's1', available: ALL_PLANTS, newPlants: [], newZombies: [], maxCards: 8, startSun: 250,
    wakwe: 'Siang bolong, tapi Pak RT turun tangan. Zombie di dekatnya jadi lebih cepat.',
    waves: [w(24, [z('abdul', 2, 4), z('udin', 1, 0)]), w(58, [z('budi', 2, 3), z('abdul', 2, 3)]), w(92, [z('abdul', 3, 2.5), z('agus', 1, 3), z('siti', 1, 3)]), w(128, [z('pakrt', 1, 0), z('abdul', 3, 2.5), z('udin', 2, 2.5)]), w(165, [z('joko', 1, 0), z('dedi', 2, 3), z('budi', 2, 3)]), w(203, [z('tono', 1, 0), z('roni', 2, 2.5), z('abdul', 4, 2)]), w(243, [z('pakrt', 1, 0), z('bangjago', 2, 5), z('udin', 4, 1.8), z('siti', 2, 3)]), w(288, [z('abdul', 8, 1.4), z('pakrt', 2, 5), z('joko', 3, 3.5), z('agus', 3, 2.5), z('dedi', 3, 2.5)], true)] },
  { id: '2-7', number: 7, name: 'Bos Kampung Kembali', stageId: 's7', available: ALL_PLANTS, newPlants: [], newZombies: [], maxCards: 8, startSun: 175,
    wakwe: 'Bos Kampung bawa pasukan penuh kali ini. Tanpa Sun langit — ingat itu.',
    waves: [w(22, [z('abdul', 2, 4)]), w(56, [z('abdul', 3, 3), z('udin', 1, 0)]), w(90, [z('abdul', 3, 2.5), z('budi', 1, 3)]), w(126, [z('udin', 2, 2.5), z('roni', 1, 3), z('abdul', 3, 2.5)]), w(164, [z('tono', 1, 0), z('budi', 2, 3), z('siti', 1, 3)], true), w(204, [z('pakrt', 1, 0), z('joko', 1, 4), z('abdul', 4, 2)]), w(244, [z('bangjago', 1, 0), z('dedi', 2, 3), z('agus', 1, 3), z('udin', 3, 2)]), w(290, [z('tono', 1, 0), z('pakrt', 1, 5), z('bangjago', 1, 8), z('abdul', 5, 2), z('boskampung', 1, 6)], true)] }
];

/** Judul bab untuk peta level. */
export const CHAPTERS: readonly { n: 1 | 2; name: string; blurb: string }[] = [
  { n: 1, name: 'Bab 1 · Kebun Wak We', blurb: 'Belajar dasar sambil mengenal semua tanaman.' },
  { n: 2, name: 'Bab 2 · Serbuan Balik', blurb: 'Zombie lebih rapat, malam dan hujan datang lebih awal.' }
];

export const LEVELS: readonly LevelDef[] = [
  ...CHAPTER_1.map((l): LevelDef => ({ ...l, chapter: 1 })),
  ...CHAPTER_2.map((l): LevelDef => ({ ...l, chapter: 2 }))
];

export const LEVEL_BY_ID: ReadonlyMap<string, LevelDef> = new Map(LEVELS.map((l) => [l.id, l]));
export const stageOf = (l: LevelDef): StageDef => STAGES.find((s) => s.id === l.stageId)!;

/** Peta simulasi untuk level + kartu pilihan pemain (dipangkas ke yang terbuka dan ≤ maxCards). */
export function mapFor(level: LevelDef, picked: readonly PlantId[] = defaultLoadout(level)): SimMapDef {
  const ok = picked.filter((p, i) => level.available.includes(p) && picked.indexOf(p) === i).slice(0, level.maxCards);
  return { id: level.id, name: level.mode === 'challenge' ? `Tantangan ${level.number} · ${level.name}` : `${level.id} ${level.name}`, loadout: ok, startSun: level.startSun, skySun: level.skySun ?? true, unlock: level.unlock, waves: level.waves };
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
