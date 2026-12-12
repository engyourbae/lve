import { PLANT_COMBAT_BY_ID, ZOMBIE_COMBAT_BY_ID } from './combat';
import type { PlantId } from './plants';
import type { ZombieId } from './zombies';

export const PLANT_COUNTER: Record<PlantId, string> = {
  suryasprout: 'Rapuh dan tidak menyerang; lindungi di lajur belakang.',
  barabiji: 'Kewalahan melawan zombie tebal atau gerombolan.',
  pakuperisai: 'Tidak melukai; butuh penyerang di belakangnya.',
  embunmadu: 'Hanya memulihkan petak di sekitarnya.',
  akarjerat: 'Damage sangat kecil dan jangkauan pendek.',
  petirpandan: 'Kurang efektif terhadap satu target tebal.',
  meriamnangka: 'Lambat menembak; zombie cepat bisa mendekat.',
  kabutmelati: 'Damage kecil; andalkan untuk menahan gerombolan.',
  rotanranger: 'HP rendah dan jeda tembak panjang.',
  lutio: 'Mahal, terbuka di gelombang 3, ultimate ber-cooldown.'
};

/** ID event suara; berkas audionya dipasang di Stage 07. */
export const plantSfx = (id: PlantId): string => (id === 'lutio' ? 'luti_o_attack' : `plant_${id}`);

/** Ringkasan angka untuk ensiklopedia, diturunkan dari data tempur. */
export function plantStats(id: PlantId): string {
  const d = PLANT_COMBAT_BY_ID.get(id)!;
  const hp = `HP ${d.hp}`;
  if (d.kind === 'producer') return `${hp}, ${d.value} Sun tiap ${d.every} dtk`;
  if (d.kind === 'heal') return `${hp}, memulihkan ${d.amount} tiap ${d.interval} dtk (area 3×3)`;
  if (d.kind === 'shooter') return `${hp}, damage ${d.damage} tiap ${d.interval} dtk, jangkauan satu lajur`;
  if (d.kind === 'strike') return `${hp}, damage ${d.damage} tiap ${d.interval} dtk, jangkauan ${d.range} petak${d.ult ? `, ultimate ${d.ult.damage} tiap ${d.ult.every} dtk` : ''}`;
  return hp;
}

const ABILITY_TEXT = (id: ZombieId): string => {
  const a = ZOMBIE_COMBAT_BY_ID.get(id)?.ability;
  if (!a) return '';
  switch (a.kind) {
    case 'shield': return `perisai ${a.hp} HP (menahan tembakan lurus)`;
    case 'armor': return `armor ${a.hp} HP`;
    case 'summon': return `memanggil zombie tiap ${a.every} dtk (maks ${a.max})`;
    case 'switch': return 'pindah lajur saat mendekat';
    case 'burrow': return 'menggali melewati pertahanan';
    case 'ranged': return `melempar batu ${a.damage} damage tiap ${a.every} dtk, jangkauan ${a.range} petak`;
    case 'aura': return `aura ${a.range} petak: zombie di dekatnya lebih cepat`;
    case 'rage': return `mengamuk di bawah ${Math.round(a.below * 100)}% HP`;
    case 'slam': return `menghentak ${a.damage} damage tiap ${a.every} dtk, lalu terdiam ${a.stun} dtk`;
  }
};

/** Ringkasan angka zombie untuk ensiklopedia, diturunkan dari data tempur. */
export function zombieStats(id: ZombieId): string {
  const d = ZOMBIE_COMBAT_BY_ID.get(id)!;
  const ab = ABILITY_TEXT(id);
  return `HP ${d.hp}, gigitan ${d.biteDamage} damage${ab ? `, ${ab}` : ''}`;
}
