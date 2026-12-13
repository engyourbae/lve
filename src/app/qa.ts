import type { GameSession } from '../game/session';
import type { PlantId } from '../game/data/plants';

/**
 * Skenario QA yang hanya aktif bila URL memuat `?qa=...` (tidak dipakai pemain biasa).
 * `perf` = 5 lajur penuh tanaman + 12 zombie, untuk mengukur FPS (docs/PROGRESS-LOG.md, e2e/perf.spec.ts).
 * `lose` = semua gerobak pengaman habis + satu zombie di dekat rumah, agar layar kalah (mis. Survival) muncul dalam hitungan detik.
 */
const MIX: readonly PlantId[] = ['suryasprout', 'barabiji', 'petirpandan', 'pakuperisai', 'akarjerat', 'kabutmelati', 'meriamnangka', 'rotanranger', 'embunmadu', 'lutio'];
const ZOMBIES = ['abdul', 'udin', 'budi', 'joko', 'siti', 'roni', 'dedi', 'agus', 'tono', 'pakrt', 'bangjago', 'abdul'] as const;

const ZOMBIES_ALL = ['abdul', 'udin', 'budi', 'joko', 'siti', 'roni', 'dedi', 'agus', 'tono', 'pakrt', 'bangjago', 'boskampung'] as const;
/** [zombie, baris, x kolom]. Disebar agar tidak bertumpuk: tiap lajur 2-3 zombie. */
const ZOMBIE_LINEUP: readonly [(typeof ZOMBIES_ALL)[number], number, number][] = [
  ['boskampung', 0, 7.4], ['abdul', 0, 4.6], ['siti', 0, 2.8],
  ['joko', 1, 7.6], ['udin', 1, 5.2], ['roni', 1, 3.2],
  ['bangjago', 2, 7.4], ['budi', 2, 5.0], ['dedi', 2, 3.0],
  ['pakrt', 3, 7.2], ['tono', 3, 4.8], ['agus', 3, 2.8],
  ['boskampung', 4, 7.4], ['bangjago', 4, 5.0], ['joko', 4, 2.8]
];

export function applyQaScenario(session: GameSession, name: string): void {
  const sim = session.sim;
  if (name === 'lose') {
    for (const g of sim.guards) g.state = 'spent';
    sim.qaAddZombie('abdul', 2, 1.4);
    return;
  }
  if (name === 'win') { // Stage 09-V5: paksa kemenangan segera (hanya QA) untuk memotret layar hasil
    const w = sim as unknown as { waveDone: boolean[]; waveStarted: number };
    w.waveStarted = sim.totalWaves; w.waveDone.fill(true);
    return;
  }
  if (name === 'fx') { // Stage 09-V5: tiap tanaman beraksi (penembak, petir, akar, meriam, kabut, Luti'o, penyembuh) di depan zombie tangguh
    const put = (pl: PlantId, row: number, col: number) => { sim.qaAddPlant(pl, row, col); return [...sim.plants.values()].find((q) => q.plant === pl && q.row === row && q.col === col); };
    put('barabiji', 0, 0); put('petirpandan', 0, 1);
    put('rotanranger', 1, 0); put('akarjerat', 1, 1);
    put('meriamnangka', 2, 0); put('kabutmelati', 2, 1);
    const lu = put('lutio', 3, 0); if (lu) lu.ultTimer = 2.5;
    put('embunmadu', 3, 1);
    const sp = put('suryasprout', 4, 1); if (sp) sp.hp = Math.round(sp.maxHp * 0.3);
    put('pakuperisai', 4, 0);
    sim.qaAddZombie('tono', 0, 4.4); sim.qaAddZombie('joko', 1, 4.6); sim.qaAddZombie('bangjago', 2, 4.8); sim.qaAddZombie('joko', 3, 4.5);
    return;
  }
  if (name === 'plants') { // Stage 09-V2: ke-10 tanaman di papan, dua kolom pertama, tanpa zombie (untuk tangkapan layar & cek terpotong)
    MIX.forEach((p, i) => sim.qaAddPlant(p, i % 5, Math.floor(i / 5) * 2 + 1));
    return;
  }
  if (name === 'zombies') { // Stage 09-V3: SEMUA 12 zombie berjajar (dua lajur penuh + sisanya), tanpa tanaman, untuk tangkapan layar & cek terpotong
    ZOMBIE_LINEUP.forEach(([z, row, x]) => sim.qaAddZombie(z, row, x));
    return;
  }
  if (name === 'wave') { // Stage 09-V3: satu gelombang campuran di papan: tanaman di kolom kiri, zombie menyebar di lima lajur (termasuk baris 1 dan 5)
    for (let row = 0; row < 5; row++) { sim.qaAddPlant(MIX[(row * 2) % MIX.length]!, row, 0); sim.qaAddPlant(MIX[(row * 2 + 1) % MIX.length]!, row, 1); }
    ZOMBIE_LINEUP.forEach(([z, row, x]) => sim.qaAddZombie(z, row, x));
    return;
  }
  if (name === 'fullboard') { // Stage 09-V1/V3: semua tanaman ditanam dan semua zombie dimunculkan di baris 1 dan 5
    MIX.forEach((p, i) => sim.qaAddPlant(p, i % 2 === 0 ? 0 : 4, Math.floor(i / 2)));
    ZOMBIES_ALL.forEach((z, i) => { sim.qaAddZombie(z, i < 6 ? 0 : 4, 8.4 - (i % 6) * 1.1); });
    return;
  }
  if (name !== 'perf') return;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) sim.qaAddPlant(MIX[(row * 3 + col) % MIX.length]!, row, col);
  ZOMBIES.forEach((z, i) => sim.qaAddZombie(z, i % 5, 6.4 + (i % 4) * 0.7));
}

export const qaName = (search: string): string | null => new URLSearchParams(search).get('qa');
