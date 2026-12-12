import type { PlantId } from './plants';
import type { ZombieId } from './zombies';
import type { WaveDef } from '../sim/waves';
import type { LevelDef } from './levels';

/**
 * Mode Challenge (Stage 09 Bagian A): tantangan pendek dengan aturan khusus.
 * SEMUA aturan ada di data `CHALLENGES` di bawah (kartu, Sun awal, Sun langit, gelombang, syarat bintang);
 * tidak ada cabang per id tantangan di kode simulasi maupun UI. Tantangan dipakai ulang lewat `LevelDef` semu
 * (mode 'challenge'), sehingga layar pilih kartu, layar bermain, dan simulasi tidak diubah.
 */

/** Syarat bintang: setiap kunci yang diisi harus terpenuhi. Kunci kosong = tanpa syarat tambahan. */
export interface StarRule {
  /** Gerobak pengaman yang boleh terpakai (0..5). */
  maxGuardsUsed?: number;
  /** Tanaman yang boleh hilang. */
  maxPlantsLost?: number;
  /** Batas waktu ronde (detik, waktu simulasi). */
  maxTime?: number;
}

export interface ChallengeCards {
  /** Daftar kartu: untuk `fixed` inilah kartu yang dibawa; selain itu pemain memilih sebagian dari sini. */
  list: readonly PlantId[];
  /** Jumlah kartu maksimum (untuk `fixed` sama dengan panjang `list`). */
  max: number;
  /** Kartu sudah ditentukan dan tidak bisa diganti pemain. */
  fixed: boolean;
}

export interface ChallengeDef {
  id: string;        // 'c1' …
  number: number;    // urutan terbuka bertahap (1..n)
  name: string;
  stageId: string;
  /** Target satu kalimat. Menang = semua gelombang ditahan (1 bintang). */
  goal: string;
  /** Aturan khusus dalam bahasa pemain (ditampilkan di briefing). */
  rules: readonly string[];
  /** Briefing Wak We. */
  wakwe: string;
  cards: ChallengeCards;
  startSun: number;
  /** false = tidak ada Sun dari langit. */
  skySun: boolean;
  waves: readonly WaveDef[];
  /** Syarat bintang 2 dan 3 (bintang 3 harus memenuhi keduanya). */
  two: StarRule;
  three: StarRule;
  /** Dirancang agar bot seimbang bisa menang (diuji >= 4 dari 6 seed). Bila false, hanya diuji idle selalu kalah. */
  botWinnable: boolean;
}

const w = (at: number, spawns: WaveDef['spawns'], big = false): WaveDef => (big ? { at, big: true, spawns } : { at, spawns });
const z = (zid: ZombieId, count: number, gap: number) => ({ zid, count, gap });

export const CHALLENGES: readonly ChallengeDef[] = [
  { id: 'c1', number: 1, name: 'Kartu Terkunci', stageId: 's1', goal: 'Tahan 5 gelombang hanya dengan tiga kartu yang sudah ditentukan.',
    rules: ['Kartu ditentukan: SuryaSprout, BaraBiji, PakuPerisai'],
    wakwe: 'Kali ini kartumu sudah Wak siapkan. Cukup tiga, tapi cukup kalau kamu pintar menatanya.',
    cards: { list: ['suryasprout', 'barabiji', 'pakuperisai'], max: 3, fixed: true }, startSun: 150, skySun: true,
    waves: [w(20, [z('abdul', 3, 4)]), w(45, [z('abdul', 3, 3), z('udin', 2, 3)]), w(72, [z('abdul', 4, 2.5), z('udin', 2, 3)]), w(100, [z('abdul', 5, 2), z('udin', 3, 2.5)]), w(130, [z('abdul', 7, 1.6), z('udin', 4, 2)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 4 }, botWinnable: true },
  { id: 'c2', number: 2, name: 'Langit Mendung', stageId: 's2', goal: 'Tahan 5 gelombang tanpa Sun dari langit.',
    rules: ['Tanpa Sun dari langit', 'Sun awal 300', 'Maksimal 4 kartu'],
    wakwe: 'Awan menutup matahari. Semua Sun harus kamu tanam sendiri lewat SuryaSprout.',
    cards: { list: ['suryasprout', 'barabiji', 'pakuperisai', 'embunmadu', 'petirpandan', 'akarjerat'], max: 4, fixed: false }, startSun: 300, skySun: false,
    waves: [w(24, [z('abdul', 2, 4)]), w(55, [z('abdul', 3, 3), z('udin', 1, 0)]), w(88, [z('abdul', 3, 2.5), z('udin', 2, 3)]), w(122, [z('abdul', 4, 2.2), z('udin', 2, 2.5)]), w(158, [z('abdul', 5, 2), z('udin', 3, 2)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 4 }, botWinnable: true },
  { id: 'c3', number: 3, name: 'Hanya Abdul', stageId: 's1', goal: 'Bertahan dari banjir Abdul: satu jenis zombie, jumlahnya sangat banyak.',
    rules: ['Hanya zombie Abdul', 'Sun awal 150', 'Maksimal 4 kartu'],
    wakwe: 'Cuma Abdul, tapi banyaknya bukan main. Peluru yang rajin lebih penting dari yang mahal.',
    cards: { list: ['suryasprout', 'barabiji', 'pakuperisai', 'petirpandan', 'meriamnangka'], max: 4, fixed: false }, startSun: 150, skySun: true,
    waves: [w(22, [z('abdul', 4, 3)]), w(52, [z('abdul', 5, 2.8)]), w(84, [z('abdul', 6, 2.4)]), w(118, [z('abdul', 8, 1.9)]), w(152, [z('abdul', 10, 1.6)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 5 }, botWinnable: true },
  { id: 'c4', number: 4, name: 'Pasukan Berbaja', stageId: 's3', goal: 'Hentikan pasukan Tono yang berlapis baja sebelum sampai ke rumah.',
    rules: ['Hanya zombie Tono (berlapis baja)', 'Sun awal 200', 'Maksimal 5 kartu'],
    wakwe: 'Baja mereka tebal dan jalannya lambat. Kamu punya waktu, asal tembakanmu tidak putus.',
    cards: { list: ['suryasprout', 'barabiji', 'pakuperisai', 'embunmadu', 'petirpandan', 'meriamnangka'], max: 5, fixed: false }, startSun: 200, skySun: true,
    waves: [w(25, [z('tono', 1, 0)]), w(65, [z('tono', 2, 8)]), w(110, [z('tono', 3, 6)]), w(155, [z('tono', 4, 5)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 4 }, botWinnable: true },
  { id: 'c5', number: 5, name: 'Modal Cekak', stageId: 's2', goal: 'Tahan 5 gelombang dengan Sun awal yang sangat kecil dan hanya tiga kartu.',
    rules: ['Sun awal hanya 50', 'Maksimal 3 kartu'],
    wakwe: 'Dompet tipis? Tanam SuryaSprout dulu, sabar, baru BaraBiji.',
    cards: { list: ['suryasprout', 'barabiji', 'pakuperisai', 'petirpandan', 'embunmadu'], max: 3, fixed: false }, startSun: 50, skySun: true,
    waves: [w(30, [z('abdul', 2, 5)]), w(62, [z('abdul', 3, 3.5)]), w(95, [z('abdul', 3, 3), z('udin', 1, 0)]), w(130, [z('abdul', 4, 2.5), z('udin', 2, 3)]), w(165, [z('abdul', 5, 2), z('udin', 3, 2.5)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 4 }, botWinnable: true },
  { id: 'c6', number: 6, name: 'Serbuan Kilat', stageId: 's5', goal: 'Tahan gelombang yang datang sangat rapat dalam waktu singkat.',
    rules: ['Gelombang sangat rapat (jeda ±18 detik)', 'Maksimal 6 kartu'],
    wakwe: 'Mereka tidak memberi napas! Pasang pertahanan sebelum gelombang pertama tiba.',
    cards: { list: ['suryasprout', 'barabiji', 'pakuperisai', 'embunmadu', 'petirpandan', 'kabutmelati', 'akarjerat'], max: 6, fixed: false }, startSun: 250, skySun: true,
    waves: [w(28, [z('abdul', 2, 3)]), w(46, [z('abdul', 3, 2.5), z('udin', 1, 0)]), w(64, [z('abdul', 3, 2.5), z('roni', 1, 3)]), w(82, [z('udin', 2, 2.5), z('abdul', 4, 2.2)]), w(100, [z('abdul', 5, 1.8), z('roni', 1, 3), z('udin', 2, 2.5)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 6, maxTime: 175 }, botWinnable: true },
  { id: 'c7', number: 7, name: 'Malam Tanpa Cahaya', stageId: 's4', goal: 'Tahan 5 gelombang di malam hari dengan kartu jamur yang sudah ditentukan.',
    rules: ['Kartu ditentukan: SuryaSprout, BaraBiji, KabutMelati, AkarJerat, PakuPerisai', 'Sun awal 200'],
    wakwe: 'Malam begini Sun jarang turun. Hemat, dan jangan sia-siakan satu pun.',
    cards: { list: ['suryasprout', 'barabiji', 'kabutmelati', 'akarjerat', 'pakuperisai'], max: 5, fixed: true }, startSun: 200, skySun: true,
    waves: [w(22, [z('abdul', 3, 4)]), w(52, [z('abdul', 3, 3), z('udin', 2, 3)]), w(84, [z('abdul', 4, 2.5), z('budi', 1, 0)]), w(118, [z('abdul', 4, 2.2), z('udin', 3, 2.5), z('budi', 1, 3)]), w(155, [z('abdul', 6, 1.8), z('budi', 2, 3), z('udin', 3, 2)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 5 }, botWinnable: true },
  { id: 'c8', number: 8, name: 'Hujan Petir', stageId: 's6', goal: 'Tahan 5 gelombang di bawah hujan dengan kartu yang sudah ditentukan.',
    rules: ['Kartu ditentukan: SuryaSprout, BaraBiji, PetirPandan, EmbunMadu, PakuPerisai', 'Sun awal 200'],
    wakwe: 'Hujan memperkuat petir. PetirPandan jadi andalanmu hari ini.',
    cards: { list: ['suryasprout', 'barabiji', 'petirpandan', 'embunmadu', 'pakuperisai'], max: 5, fixed: true }, startSun: 200, skySun: true,
    waves: [w(24, [z('abdul', 2, 4)]), w(56, [z('abdul', 3, 3), z('budi', 1, 0)]), w(90, [z('abdul', 3, 2.5), z('udin', 2, 3), z('agus', 1, 0)]), w(126, [z('budi', 2, 3), z('abdul', 3, 2.5), z('dedi', 1, 3)]), w(165, [z('abdul', 5, 2), z('udin', 3, 2.5), z('agus', 1, 3), z('dedi', 1, 4)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 5 }, botWinnable: true },
  { id: 'c9', number: 9, name: 'Raksasa Kampung', stageId: 's7', goal: 'Hadapi barisan Joko yang tangguh tanpa Sun dari langit.',
    rules: ['Hanya zombie Joko (tangguh dan lambat)', 'Tanpa Sun dari langit', 'Sun awal 300', 'Maksimal 5 kartu'],
    wakwe: 'Joko jalannya lambat tapi gigitannya sakit. Tahan di depan, tembak dari belakang.',
    cards: { list: ['suryasprout', 'barabiji', 'pakuperisai', 'petirpandan', 'embunmadu', 'meriamnangka'], max: 5, fixed: false }, startSun: 300, skySun: false,
    waves: [w(30, [z('joko', 1, 0)]), w(75, [z('joko', 2, 8)]), w(125, [z('joko', 2, 5)]), w(175, [z('joko', 3, 5)], true)],
    two: { maxGuardsUsed: 2 }, three: { maxGuardsUsed: 0, maxPlantsLost: 5 }, botWinnable: true },
  { id: 'c10', number: 10, name: "Duel Luti'o", stageId: 's1', goal: "Tahan lima gelombang berat dengan Luti'o sebagai kartu andalan.",
    rules: ["Kartu ditentukan: SuryaSprout, BaraBiji, PakuPerisai, Luti'o", 'Sun awal 200'],
    wakwe: "Ujian terakhir. Luti'o mahal, tapi dia yang membalik keadaan. Simpan Sun-nya!",
    cards: { list: ['suryasprout', 'barabiji', 'pakuperisai', 'lutio'], max: 4, fixed: true }, startSun: 200, skySun: true,
    waves: [w(24, [z('abdul', 4, 3)]), w(58, [z('abdul', 4, 2.5), z('budi', 2, 3)]), w(92, [z('joko', 1, 0), z('abdul', 5, 2), z('udin', 3, 2.5)]), w(128, [z('pakrt', 1, 0), z('abdul', 6, 1.8), z('budi', 2, 3)]), w(168, [z('bangjago', 1, 0), z('abdul', 8, 1.5), z('joko', 2, 4)], true)],
    two: { maxGuardsUsed: 3 }, three: { maxGuardsUsed: 1, maxPlantsLost: 8 }, botWinnable: false }
];

export const CHALLENGE_BY_ID: ReadonlyMap<string, ChallengeDef> = new Map(CHALLENGES.map((c) => [c.id, c]));
export const CHALLENGE_PREFIX = 'C-';
export const challengeLevelId = (id: string): string => `${CHALLENGE_PREFIX}${id}`;

/** Apakah hasil ronde memenuhi satu syarat bintang. */
export function meetsRule(r: StarRule, guardsUsed: number, plantsLost: number, time: number): boolean {
  return (r.maxGuardsUsed === undefined || guardsUsed <= r.maxGuardsUsed)
    && (r.maxPlantsLost === undefined || plantsLost <= r.maxPlantsLost)
    && (r.maxTime === undefined || time <= r.maxTime);
}

/** Bintang tantangan: 0 = kalah; 1 = menang; 2 = memenuhi `two`; 3 = memenuhi `two` dan `three`. */
export function starsForChallenge(c: Pick<ChallengeDef, 'two' | 'three'>, won: boolean, guardsUsed: number, plantsLost: number, time: number): 0 | 1 | 2 | 3 {
  if (!won) return 0;
  if (!meetsRule(c.two, guardsUsed, plantsLost, time)) return 1;
  return meetsRule(c.three, guardsUsed, plantsLost, time) ? 3 : 2;
}

/** Syarat bintang dalam kalimat pemain, mis. "gerobak terpakai ≤ 2". */
export function ruleText(r: StarRule): string {
  const parts: string[] = [];
  if (r.maxGuardsUsed !== undefined) parts.push(r.maxGuardsUsed === 0 ? 'tanpa gerobak pengaman terpakai' : `gerobak terpakai paling banyak ${r.maxGuardsUsed}`);
  if (r.maxPlantsLost !== undefined) parts.push(`tanaman hilang paling banyak ${r.maxPlantsLost}`);
  if (r.maxTime !== undefined) parts.push(`selesai dalam ${r.maxTime} detik`);
  return parts.length ? parts.join(', ') : 'menang';
}

/** LevelDef semu agar layar pilih kartu, layar bermain, dan simulasi dipakai ulang tanpa cabang baru. */
export function challengeLevel(c: ChallengeDef): LevelDef {
  return {
    id: challengeLevelId(c.id), chapter: 2, number: c.number, mode: 'challenge', challengeId: c.id, name: c.name, stageId: c.stageId,
    available: c.cards.list, newPlants: [], newZombies: [], maxCards: c.cards.max, startSun: c.startSun, skySun: c.skySun,
    fixedCards: c.cards.fixed, waves: c.waves, wakwe: c.wakwe
  };
}
