import type { PlantId } from './plants';
import type { ZombieId } from './zombies';
import type { LevelDef } from './levels';

/**
 * Stage 08 Bagian C: tip pengenalan singkat untuk tanaman dan zombie baru.
 * Angka di teks harus sama dengan data tempur (src/game/data/combat.ts); dijaga tes `tests/polish.test.ts`.
 */
export const PLANT_TIPS: Readonly<Record<PlantId, string>> = {
  suryasprout: 'Menghasilkan 25 Sun tiap 12 detik. Tanam lebih dulu di lajur belakang dan lindungi.',
  barabiji: 'Menembak lurus di lajurnya (20 damage tiap 1,4 dtk). Tanam di lajur yang dilewati zombie.',
  pakuperisai: 'Tembok berdarah 1200. Tanam di depan penembak supaya zombie sibuk memakannya.',
  embunmadu: 'Memulihkan 60 HP tiap 4 dtk untuk tanaman di sekitarnya (area 3×3).',
  akarjerat: 'Menjerat zombie dalam 2,5 petak dan memperlambatnya. Taruh di depan penembak.',
  petirpandan: 'Petir menyambar sampai 3 zombie sekaligus dalam 5 petak. Andalan melawan rombongan.',
  meriamnangka: 'Ledakan area 120 damage dari jauh, tetapi hanya menembak tiap 6 dtk. Menembus perisai Budi.',
  kabutmelati: 'Kabut menyerang dan memperlambat zombie dalam 3 petak. Lebih murah dan kuat di malam hari.',
  rotanranger: 'Tembakan cepat dan kuat (35 damage), tetapi jedanya 2,2 dtk dan darahnya rendah.',
  lutio: "Penjaga berdarah 900. Ultimate 300 damage tiap 30 dtk bila ada 3 zombie atau lebih di jangkauan."
};

export const ZOMBIE_TIPS: Readonly<Record<ZombieId, string>> = {
  abdul: 'Zombie dasar (200 HP) yang berjalan lurus ke rumah. Semua serangan efektif.',
  udin: 'Berlari dua kali lebih cepat tetapi rapuh (120 HP). Tahan dengan PakuPerisai dan perlambat.',
  budi: 'Perisai 250 HP menahan tembakan lurus. Serangan area atau lengkung menembusnya.',
  joko: 'Raksasa lamban (640 HP) dengan gigitan keras. Perlambat lalu serang beruntun.',
  siti: 'Memanggil Abdul tambahan tiap 9 detik (maksimal 2). Rapuh (150 HP), jadi kalahkan lebih dulu.',
  roni: 'Bisa pindah lajur saat mendekat; balonnya menandai niat itu. Jangan hanya menjaga satu lajur.',
  dedi: 'Menggali di bawah tanah (terlihat dari gundukan) dan muncul di belakang pertahanan. Sisakan penjaga di belakang.',
  agus: 'Melempar batu dari 3 petak (20 damage tiap 2 dtk). Tubuhnya kurus: tembak sebelum ia dekat.',
  tono: 'Armor 400 HP di atas tubuhnya (220 HP). Serangan area dua kali lebih kuat terhadapnya.',
  pakrt: 'Aura 2 petak membuat zombie di dekatnya 35% lebih cepat. Kalahkan lebih dulu (420 HP).',
  bangjago: 'Elite 700 HP yang mengamuk saat darahnya tinggal separuh. Perlambatan sangat efektif.',
  boskampung: 'Bos 1800 HP yang lamban. Tiap 8 dtk ia menghentak (150 damage), lalu terdiam 2,5 dtk dan lebih rapuh: serang saat itu.'
};

/** Kunci "sudah dilihat" di progres. */
export const seenKey = {
  plant: (id: string): string => `plant:${id}`,
  zombie: (id: string): string => `zombie:${id}`,
  level: (id: string): string => `level:${id}`
};

export interface IntroItem { kind: 'plant' | 'zombie'; id: string; key: string; tip: string }

/**
 * Pengenalan yang perlu ditampilkan sebelum level mulai: tanaman/zombie baru level ini yang belum pernah dikenalkan.
 * Level 1-1 dilewati (ditangani tutorial "Cara Bermain"); Survival tidak memperkenalkan apa pun.
 */
export function introItems(level: LevelDef, hasSeen: (key: string) => boolean): IntroItem[] {
  if (level.mode === 'survival' || (level.chapter === 1 && level.number === 1)) return [];
  const out: IntroItem[] = [];
  for (const id of level.newPlants) { const key = seenKey.plant(id); if (!hasSeen(key)) out.push({ kind: 'plant', id, key, tip: PLANT_TIPS[id] }); }
  for (const id of level.newZombies) { const key = seenKey.zombie(id); if (!hasSeen(key)) out.push({ kind: 'zombie', id, key, tip: ZOMBIE_TIPS[id] }); }
  return out;
}
