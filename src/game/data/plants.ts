import type { AnimSpec, Hitbox } from './visual';

export type PlantId =
  | 'suryasprout' | 'barabiji' | 'pakuperisai' | 'embunmadu' | 'akarjerat'
  | 'petirpandan' | 'meriamnangka' | 'kabutmelati' | 'rotanranger' | 'lutio';

export type PlantCategory = 'Ekonomi' | 'Penyerang' | 'Pertahanan' | 'Dukungan' | 'Kontrol' | 'Artileri' | 'Area' | 'Ultimate';

export interface PlantVisualDef {
  id: PlantId;
  name: string;
  category: PlantCategory;
  role: string;        // fungsi strategis singkat
  description: string; // untuk kartu / ensiklopedia
  /** PROVISIONAL — angka final ditentukan di Stage 03/04/09 (lihat docs/BALANCE.md). */
  provisionalCost: number;
  provisionalCooldown: number; // detik
  palette: { body: string; accent: string; dark: string };
  hitbox: Hitbox;
  anim: AnimSpec;
}

const anim = (bob: number, sway: number, period: number): AnimSpec => ({
  idleBob: bob, idleSway: sway, period, blinkEvery: [2600, 5200]
});

export const PLANTS: readonly PlantVisualDef[] = [
  { id: 'suryasprout', name: 'SuryaSprout', category: 'Ekonomi', role: 'Menghasilkan Sun',
    description: 'Tunas ceria yang menyimpan cahaya matahari dan membagikannya.',
    provisionalCost: 50, provisionalCooldown: 7, palette: { body: '#ffd24a', accent: '#ff9f1c', dark: '#6b4a00' },
    hitbox: { x: 28, y: 14, w: 72, h: 104 }, anim: anim(2.2, 2.5, 2400) },
  { id: 'barabiji', name: 'BaraBiji', category: 'Penyerang', role: 'Penyerang cepat',
    description: 'Biji berbara yang menembakkan bijinya bertubi-tubi.',
    provisionalCost: 100, provisionalCooldown: 7, palette: { body: '#e8553d', accent: '#ffb347', dark: '#5a1a10' },
    hitbox: { x: 30, y: 20, w: 74, h: 98 }, anim: anim(1.6, 1.8, 1500) },
  { id: 'pakuperisai', name: 'PakuPerisai', category: 'Pertahanan', role: 'Penahan serangan',
    description: 'Pakis berlapis yang melebar menjadi perisai hidup.',
    provisionalCost: 50, provisionalCooldown: 20, palette: { body: '#3f9b55', accent: '#8fd694', dark: '#14391f' },
    hitbox: { x: 14, y: 24, w: 100, h: 94 }, anim: anim(0.8, 1.2, 3200) },
  { id: 'embunmadu', name: 'EmbunMadu', category: 'Dukungan', role: 'Menyembuhkan tanaman',
    description: 'Tetesan embun bermahkota madu yang memulihkan tetangganya.',
    provisionalCost: 75, provisionalCooldown: 10, palette: { body: '#6ec6ff', accent: '#ffc247', dark: '#12476b' },
    hitbox: { x: 34, y: 10, w: 60, h: 108 }, anim: anim(3, 2, 2800) },
  { id: 'akarjerat', name: 'AkarJerat', category: 'Kontrol', role: 'Memperlambat zombie',
    description: 'Akar licin yang menjalar dan menjerat langkah musuh.',
    provisionalCost: 75, provisionalCooldown: 10, palette: { body: '#8a6a3f', accent: '#7fbf5a', dark: '#33220f' },
    hitbox: { x: 10, y: 52, w: 108, h: 66 }, anim: anim(1.2, 3, 2000) },
  { id: 'petirpandan', name: 'PetirPandan', category: 'Penyerang', role: 'Serangan berantai',
    description: 'Daun pandan runcing yang menyalurkan petir ke banyak target.',
    provisionalCost: 125, provisionalCooldown: 10, palette: { body: '#46b36b', accent: '#ffe94a', dark: '#103d22' },
    hitbox: { x: 20, y: 6, w: 88, h: 112 }, anim: anim(1.4, 1.5, 1200) },
  { id: 'meriamnangka', name: 'MeriamNangka', category: 'Artileri', role: 'Damage besar, lambat',
    description: 'Nangka raksasa berlaras yang melontarkan buah berat.',
    provisionalCost: 175, provisionalCooldown: 12, palette: { body: '#b9b84a', accent: '#ffe27a', dark: '#4a4a12' },
    hitbox: { x: 16, y: 30, w: 98, h: 88 }, anim: anim(1.0, 1, 3400) },
  { id: 'kabutmelati', name: 'KabutMelati', category: 'Area', role: 'Area & gangguan',
    description: 'Jamur berbunga melati yang menebar kabut pengacau.',
    provisionalCost: 100, provisionalCooldown: 10, palette: { body: '#b48be0', accent: '#ffffff', dark: '#3e2766' },
    hitbox: { x: 18, y: 18, w: 94, h: 100 }, anim: anim(1.8, 2.2, 2600) },
  { id: 'rotanranger', name: 'RotanRanger', category: 'Penyerang', role: 'Jarak jauh',
    description: 'Rotan jangkung bertopi ranger yang membidik dari jauh.',
    provisionalCost: 125, provisionalCooldown: 10, palette: { body: '#c99a52', accent: '#4caf50', dark: '#4d3512' },
    hitbox: { x: 38, y: 4, w: 56, h: 114 }, anim: anim(1.6, 2.8, 2200) },
  { id: 'lutio', name: "Luti'o", category: 'Ultimate', role: 'Penjaga Ultimate',
    description: 'Penjaga legendaris kebun Wak We. Kuat, mahal, dan butuh waktu untuk siap kembali.',
    provisionalCost: 350, provisionalCooldown: 45, palette: { body: '#2fd3c0', accent: '#ffd24a', dark: '#0b3b46' },
    hitbox: { x: 14, y: 2, w: 100, h: 116 }, anim: { idleBob: 3.4, idleSway: 1.6, period: 2600, blinkEvery: [2200, 4200] } }
];

export const PLANT_BY_ID: ReadonlyMap<PlantId, PlantVisualDef> = new Map(PLANTS.map((p) => [p.id, p]));
