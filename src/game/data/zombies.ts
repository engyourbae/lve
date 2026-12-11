import type { AnimSpec, Hitbox } from './visual';

export type ZombieId =
  | 'abdul' | 'udin' | 'budi' | 'joko' | 'siti' | 'roni'
  | 'dedi' | 'agus' | 'tono' | 'pakrt' | 'bangjago' | 'boskampung';

export interface ZombieVisualDef {
  id: ZombieId;
  name: string;
  archetype: string;
  description: string;
  weakness: string;        // kelemahan yang dapat dieksploitasi (teks; mekanik di Stage 05)
  /** Skala tampilan relatif terhadap 1 sel; hanya visual. */
  displayScale: number;
  walkPeriod: number;      // ms per langkah (visual)
  palette: { skin: string; cloth: string; accent: string };
  hitbox: Hitbox;
  anim: AnimSpec;
}

const a = (bob: number, sway: number, period: number): AnimSpec => ({
  idleBob: bob, idleSway: sway, period, blinkEvery: [3000, 6000]
});

export const ZOMBIES: readonly ZombieVisualDef[] = [
  { id: 'abdul', name: 'Abdul', archetype: 'Zombie dasar', description: 'Berjalan lurus ke rumah tanpa banyak gaya.',
    weakness: 'Tidak punya pertahanan; semua serangan efektif.', displayScale: 1, walkPeriod: 900,
    palette: { skin: '#9bbf8a', cloth: '#5b7fa6', accent: '#e0c27a' }, hitbox: { x: 38, y: 14, w: 56, h: 104 }, anim: a(2, 3, 900) },
  { id: 'udin', name: 'Udin', archetype: 'Zombie cepat', description: 'Pelari kurus berikat kepala yang melesat ke depan.',
    weakness: 'HP rendah; mudah diperlambat.', displayScale: 0.9, walkPeriod: 420,
    palette: { skin: '#a8c98f', cloth: '#d9644a', accent: '#ffe066' }, hitbox: { x: 40, y: 20, w: 50, h: 98 }, anim: a(3, 6, 420) },
  { id: 'budi', name: 'Budi', archetype: 'Pembawa perisai', description: 'Membawa perisai anyaman bambu di depan tubuhnya.',
    weakness: 'Perisai menahan tembakan lurus; serangan area/lengkung menembusnya.', displayScale: 1.05, walkPeriod: 1000,
    palette: { skin: '#92b883', cloth: '#7a5c3a', accent: '#d8b36a' }, hitbox: { x: 24, y: 14, w: 76, h: 104 }, anim: a(1.6, 2, 1000) },
  { id: 'joko', name: 'Joko', archetype: 'Bertubuh besar', description: 'Raksasa lamban yang mampu menahan banyak serangan.',
    weakness: 'Lambat; rentan efek slow dan serangan beruntun.', displayScale: 1.3, walkPeriod: 1500,
    palette: { skin: '#8fb07e', cloth: '#6b3f3f', accent: '#caa24a' }, hitbox: { x: 20, y: 6, w: 88, h: 112 }, anim: a(1.4, 1.6, 1500) },
  { id: 'siti', name: 'Siti', archetype: 'Pendukung', description: 'Memanggil rekan dengan pengeras suara dan memberi semangat.',
    weakness: 'Rapuh; prioritaskan sebelum rombongan mendekat.', displayScale: 1, walkPeriod: 950,
    palette: { skin: '#a2c590', cloth: '#c0449a', accent: '#ffd24a' }, hitbox: { x: 36, y: 12, w: 62, h: 106 }, anim: a(2, 3, 950) },
  { id: 'roni', name: 'Roni', archetype: 'Pengalih perhatian', description: 'Membawa balon dan melambai untuk mengecoh tanaman.',
    weakness: 'Tipuannya mudah dibaca; balon menandai niat pindah lajur.', displayScale: 1, walkPeriod: 850,
    palette: { skin: '#9fc78a', cloth: '#3aa3a0', accent: '#ff6b6b' }, hitbox: { x: 36, y: 0, w: 58, h: 118 }, anim: a(2.6, 4, 850) },
  { id: 'dedi', name: 'Dedi', archetype: 'Penggali', description: 'Bertopi tambang; menggali dan muncul di belakang pertahanan.',
    weakness: 'Terlihat dari gundukan tanah saat menggali.', displayScale: 1, walkPeriod: 1100,
    palette: { skin: '#94b87f', cloth: '#d8a21f', accent: '#fff2a8' }, hitbox: { x: 36, y: 16, w: 60, h: 102 }, anim: a(1.8, 2.4, 1100) },
  { id: 'agus', name: 'Agus', archetype: 'Jarak jauh', description: 'Melontarkan batu dengan ketapel dari kejauhan.',
    weakness: 'Tubuh kurus; mati cepat jika dijangkau tanaman jarak jauh.', displayScale: 1, walkPeriod: 1000,
    palette: { skin: '#a5c892', cloth: '#6d8f3c', accent: '#b38b5a' }, hitbox: { x: 34, y: 14, w: 66, h: 104 }, anim: a(1.8, 2.6, 1000) },
  { id: 'tono', name: 'Tono', archetype: 'Berlapis armor', description: 'Memakai panci dan pelat bekas sebagai baju zirah.',
    weakness: 'Armor bisa dihancurkan; serangan besar efektif.', displayScale: 1.15, walkPeriod: 1250,
    palette: { skin: '#8dac7c', cloth: '#7d8794', accent: '#c7ced6' }, hitbox: { x: 26, y: 8, w: 78, h: 110 }, anim: a(1.3, 1.8, 1250) },
  { id: 'pakrt', name: 'Pak RT', archetype: 'Kapten zombie', description: 'Memimpin gelombang dengan peluit dan selempang jabatan.',
    weakness: 'Aura bantuannya hilang jika dikalahkan lebih dulu.', displayScale: 1.15, walkPeriod: 1050,
    palette: { skin: '#98bd86', cloth: '#2e6f4e', accent: '#f2c744' }, hitbox: { x: 30, y: 6, w: 72, h: 112 }, anim: a(1.8, 2.2, 1050) },
  { id: 'bangjago', name: 'Bang Jago', archetype: 'Elite', description: 'Jagoan kampung berotot dengan gaya paling garang.',
    weakness: 'Agresif tetapi lurus; kontrol (slow/stun) sangat efektif.', displayScale: 1.25, walkPeriod: 800,
    palette: { skin: '#8fb67d', cloth: '#a62b2b', accent: '#ffd24a' }, hitbox: { x: 22, y: 2, w: 86, h: 116 }, anim: a(2.4, 3.2, 800) },
  { id: 'boskampung', name: 'Bos Kampung', archetype: 'Final boss', description: 'Penguasa gerombolan dengan tongkat bambu dan jubah kebesaran.',
    weakness: 'Fase berganti dengan tanda jelas; celah terbuka setelah serangan besar.', displayScale: 1.55, walkPeriod: 1600,
    palette: { skin: '#86a876', cloth: '#5a2d82', accent: '#ffcc33' }, hitbox: { x: 12, y: 0, w: 104, h: 118 }, anim: a(1.4, 1.6, 1600) }
];

export const ZOMBIE_BY_ID: ReadonlyMap<ZombieId, ZombieVisualDef> = new Map(ZOMBIES.map((z) => [z.id, z]));
