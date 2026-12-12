import type { GameSession } from '../game/session';
import type { PlantId } from '../game/data/plants';

/**
 * Skenario QA yang hanya aktif bila URL memuat `?qa=...` (tidak dipakai pemain biasa).
 * `perf` = 5 lajur penuh tanaman + 12 zombie, untuk mengukur FPS (docs/PROGRESS-LOG.md, e2e/perf.spec.ts).
 * `lose` = semua gerobak pengaman habis + satu zombie di dekat rumah, agar layar kalah (mis. Survival) muncul dalam hitungan detik.
 */
const MIX: readonly PlantId[] = ['suryasprout', 'barabiji', 'petirpandan', 'pakuperisai', 'akarjerat', 'kabutmelati', 'meriamnangka', 'rotanranger', 'embunmadu', 'lutio'];
const ZOMBIES = ['abdul', 'udin', 'budi', 'joko', 'siti', 'roni', 'dedi', 'agus', 'tono', 'pakrt', 'bangjago', 'abdul'] as const;

export function applyQaScenario(session: GameSession, name: string): void {
  const sim = session.sim;
  if (name === 'lose') {
    for (const g of sim.guards) g.state = 'spent';
    sim.qaAddZombie('abdul', 2, 1.4);
    return;
  }
  if (name === 'plants') { // Stage 09-V2: ke-10 tanaman di papan, dua kolom pertama, tanpa zombie (untuk tangkapan layar & cek terpotong)
    MIX.forEach((p, i) => sim.qaAddPlant(p, i % 5, Math.floor(i / 5) * 2 + 1));
    return;
  }
  if (name !== 'perf') return;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) sim.qaAddPlant(MIX[(row * 3 + col) % MIX.length]!, row, col);
  ZOMBIES.forEach((z, i) => sim.qaAddZombie(z, i % 5, 6.4 + (i % 4) * 0.7));
}

export const qaName = (search: string): string | null => new URLSearchParams(search).get('qa');
