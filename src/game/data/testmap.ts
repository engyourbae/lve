import type { SimMapDef } from '../sim/waves';

/**
 * Peta uji Stage 03: 5 lajur, 3 tanaman & 3 zombie placeholder, 5 gelombang. Dipakai oleh semua lingkungan
 * sampai level nyata dibuat. Efek lingkungan (malam, hujan, kabut, dst.) berlaku sejak Stage 06 lewat data di envEffects.ts.
 */
export const TEST_MAP: SimMapDef = {
  id: 'peta-uji',
  name: 'Peta Uji',
  loadout: ['suryasprout', 'barabiji', 'pakuperisai',
    'embunmadu', 'akarjerat', 'petirpandan', 'meriamnangka', 'kabutmelati', 'rotanranger', 'lutio'],
  startSun: 150,
  unlock: { lutio: 3 },
  skySun: true,
  waves: [
    { at: 18, spawns: [{ zid: 'abdul', count: 2, gap: 5 }] },
    { at: 50, spawns: [{ zid: 'abdul', count: 2, gap: 4 }, { zid: 'udin', count: 1, gap: 0 }] },
    { at: 84, spawns: [{ zid: 'abdul', count: 3, gap: 3 }, { zid: 'udin', count: 2, gap: 3 }] },
    { at: 120, spawns: [{ zid: 'abdul', count: 3, gap: 2.5 }, { zid: 'udin', count: 2, gap: 2.5 }, { zid: 'joko', count: 1, gap: 0 }] },
    { at: 158, big: true, spawns: [{ zid: 'abdul', count: 4, gap: 2 }, { zid: 'udin', count: 3, gap: 2 }, { zid: 'joko', count: 2, gap: 2 }] },
    { at: 200, spawns: [{ zid: 'budi', count: 2, gap: 4 }, { zid: 'siti', count: 1, gap: 4 }, { zid: 'roni', count: 1, gap: 0 }] },
    { at: 240, spawns: [{ zid: 'dedi', count: 1, gap: 4 }, { zid: 'agus', count: 1, gap: 4 }, { zid: 'tono', count: 1, gap: 0 }] },
    { at: 285, big: true, spawns: [{ zid: 'pakrt', count: 1, gap: 3 }, { zid: 'bangjago', count: 1, gap: 6 }, { zid: 'boskampung', count: 1, gap: 0 }] }
  ]
};
