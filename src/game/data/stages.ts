import type { ZombieId } from './zombies';
import { EFFECTS, type EnvEffects } from './envEffects';

export type WeatherKind = 'none' | 'rain' | 'mist' | 'fireflies' | 'wind' | 'embers';

export interface EnvironmentDef {
  id: string;
  name: string;
  summary: string;
  /** Penjelasan efek gameplay yang BERLAKU (Stage 06); ditampilkan di briefing dan ensiklopedia. */
  effects: readonly string[];
  /** Aturan efek (data) yang dibaca simulasi. */
  fx: EnvEffects;
  /** Kunci atmosfer visual: awan berbayang, daun jatuh, dll. */
  ambience: { clouds: boolean; leaves: boolean; cloudShadow: boolean; dim: number; topLaneShade: boolean };
  palette: { skyTop: string; skyBottom: string; far: string; soilA: string; soilB: string; grass: string; fence: string };
  overlay: { color: string; alpha: number };
  weather: WeatherKind;
  puddles: boolean;
  bossArena: boolean;
}

export interface StageDef {
  id: string;
  number: number;
  name: string;
  env: EnvironmentDef;
  waveCount: number; // tampilan HUD (pratinjau); data final di Stage 05/06
  previewZombies: readonly ZombieId[];
}

const env = (e: EnvironmentDef): EnvironmentDef => e;

export const ENVIRONMENTS: readonly EnvironmentDef[] = [
  env({ id: 'halaman', name: 'Halaman Rumah Wak We', summary: 'Siang cerah di depan rumah. Cocok untuk belajar dasar.',
    effects: ['Siang: tidak ada efek khusus', 'Sun jatuh dari langit secara berkala'],
    fx: EFFECTS.siang, ambience: { clouds: true, leaves: true, cloudShadow: true, dim: 0, topLaneShade: false },
    palette: { skyTop: '#6ec6ff', skyBottom: '#d8f3ff', far: '#4c9a6a', soilA: '#8b5a34', soilB: '#7d4f2d', grass: '#58b04a', fence: '#c9a063' },
    overlay: { color: '#fff4c2', alpha: 0.05 }, weather: 'wind', puddles: false, bossArena: false }),
  env({ id: 'belakang', name: 'Kebun Belakang', summary: 'Sore hangat dengan pohon pisang lebat.',
    effects: ['Sore: Sun dari langit jatuh 25% lebih jarang', 'Bayangan panjang menggelapkan dua lajur atas (tampilan saja, tidak memengaruhi aturan)'],
    fx: EFFECTS.sore, ambience: { clouds: true, leaves: true, cloudShadow: true, dim: 0.04, topLaneShade: true },
    palette: { skyTop: '#ff9f6b', skyBottom: '#ffe0a8', far: '#3f8a58', soilA: '#855432', soilB: '#774a2a', grass: '#4fa243', fence: '#b98a52' },
    overlay: { color: '#ff8a3d', alpha: 0.16 }, weather: 'wind', puddles: false, bossArena: false }),
  env({ id: 'tanahbasah', name: 'Area Tanah Basah', summary: 'Tanah licin sehabis hujan.',
    effects: ['Genangan menandai petak licin: zombie di genangan bergerak 20% lebih lambat', 'Sun langit dan tanaman tidak berubah'],
    fx: EFFECTS.tanahBasah, ambience: { clouds: true, leaves: false, cloudShadow: true, dim: 0.05, topLaneShade: false },
    palette: { skyTop: '#8fb3c9', skyBottom: '#cfe3ec', far: '#3d7d5c', soilA: '#5f3d27', soilB: '#553622', grass: '#3f9060', fence: '#a98354' },
    overlay: { color: '#6fa3c0', alpha: 0.12 }, weather: 'none', puddles: true, bossArena: false }),
  env({ id: 'malam', name: 'Halaman Malam', summary: 'Gelap dan sunyi; kunang-kunang menemani.',
    effects: ['Malam: Sun dari langit jatuh jauh lebih jarang (sekitar 2,4× lebih lama)', 'Tanaman jamur (KabutMelati) 20% lebih murah dan 25% lebih kuat', 'Layar lebih gelap; SuryaSprout dan Luti\'o memancarkan cahaya'],
    fx: EFFECTS.malam, ambience: { clouds: false, leaves: false, cloudShadow: false, dim: 0.1, topLaneShade: false },
    palette: { skyTop: '#0c1636', skyBottom: '#243a6b', far: '#1d4a47', soilA: '#4a2f1e', soilB: '#412919', grass: '#2d6b45', fence: '#8a6a40' },
    overlay: { color: '#0a1230', alpha: 0.38 }, weather: 'fireflies', puddles: false, bossArena: false }),
  env({ id: 'kabut', name: 'Kebun Berkabut', summary: 'Kabut tebal menyembunyikan musuh jauh.',
    effects: ['Kabut: tanaman hanya membidik zombie sejauh 4,5 petak di depannya', 'SuryaSprout dan Luti\'o menerangi petak sekitarnya (+3 petak jangkauan)', 'Zombie dalam kabut tampak samar tetapi tetap terkena serangan yang mengenainya'],
    fx: EFFECTS.kabut, ambience: { clouds: true, leaves: false, cloudShadow: false, dim: 0.02, topLaneShade: false },
    palette: { skyTop: '#b9c8cf', skyBottom: '#e8eef0', far: '#6b9a86', soilA: '#7a5a3c', soilB: '#6e5035', grass: '#6fa86a', fence: '#b6a07a' },
    overlay: { color: '#eef3f5', alpha: 0.2 }, weather: 'mist', puddles: false, bossArena: false }),
  env({ id: 'hujan', name: 'Area Hujan', summary: 'Hujan deras mengguyur seluruh kebun.',
    effects: ['Hujan: BaraBiji (api) 30% lebih lemah, MeriamNangka (ledakan) 15% lebih lemah', 'PetirPandan (petir) 30% lebih kuat', 'Genangan membuat zombie 22% lebih lambat di petak itu'],
    fx: EFFECTS.hujan, ambience: { clouds: true, leaves: false, cloudShadow: false, dim: 0.06, topLaneShade: false },
    palette: { skyTop: '#5b7388', skyBottom: '#9db1bf', far: '#33684f', soilA: '#58392a', soilB: '#4f3324', grass: '#357a4f', fence: '#947550' },
    overlay: { color: '#2b4560', alpha: 0.22 }, weather: 'rain', puddles: true, bossArena: false }),
  env({ id: 'bos', name: 'Arena Bos Kampung', summary: 'Pagar rusak dan langit merah menyambut sang bos.',
    effects: ['Arena bos: tidak ada Sun dari langit (diganti +200 Sun di awal) — andalkan SuryaSprout', 'Pagar rusak dan tanah retak (tampilan)', 'Bos memberi aba-aba sebelum hentakan besar'],
    fx: EFFECTS.bos, ambience: { clouds: true, leaves: false, cloudShadow: false, dim: 0.06, topLaneShade: false },
    palette: { skyTop: '#4a1630', skyBottom: '#c2553a', far: '#4a3a3a', soilA: '#5e3326', soilB: '#532c20', grass: '#4a5a2e', fence: '#6e4a36' },
    overlay: { color: '#7a0f1f', alpha: 0.2 }, weather: 'embers', puddles: false, bossArena: true })
];

const ZSETS: readonly (readonly ZombieId[])[] = [
  ['abdul', 'udin', 'budi'], ['abdul', 'joko', 'siti'], ['roni', 'dedi', 'agus'],
  ['udin', 'tono', 'pakrt'], ['abdul', 'agus', 'bangjago'], ['budi', 'joko', 'tono'], ['pakrt', 'bangjago', 'boskampung']
];

export const STAGES: readonly StageDef[] = ENVIRONMENTS.map((e, i) => ({
  id: `s${i + 1}`, number: i + 1, name: e.name, env: e, waveCount: 6 + i * 2, previewZombies: ZSETS[i] ?? ZSETS[0]!
}));
