import type { GameSession } from '../game/session';
import type { PlantId } from '../game/data/plants';

/**
 * Skenario QA yang hanya aktif bila URL memuat `?qa=...` (tidak dipakai pemain biasa).
 * `perf` = 5 lajur penuh tanaman + 12 zombie, untuk mengukur FPS (docs/PROGRESS-LOG.md, e2e/perf.spec.ts).
 */
const MIX: readonly PlantId[] = ['suryasprout', 'barabiji', 'petirpandan', 'pakuperisai', 'akarjerat', 'kabutmelati', 'meriamnangka', 'rotanranger', 'embunmadu', 'lutio'];
const ZOMBIES = ['abdul', 'udin', 'budi', 'joko', 'siti', 'roni', 'dedi', 'agus', 'tono', 'pakrt', 'bangjago', 'abdul'] as const;

export function applyQaScenario(session: GameSession, name: string): void {
  if (name !== 'perf') return;
  const sim = session.sim;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) sim.qaAddPlant(MIX[(row * 3 + col) % MIX.length]!, row, col);
  ZOMBIES.forEach((z, i) => sim.qaAddZombie(z, i % 5, 6.4 + (i % 4) * 0.7));
}

export const qaName = (search: string): string | null => new URLSearchParams(search).get('qa');
