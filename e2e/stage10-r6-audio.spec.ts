import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { formatMix, measureMix } from './helpersAudio';

/** R6 — campuran suara diukur dengan Web Audio nyata (OfflineAudioContext). Ambang ada di docs/AUDIO-MIX.md. */
test.describe('R6 campuran suara (Web Audio nyata)', () => {
  test('kenyaringan efek, musik, pembatas, dan ducking dalam ambang', async ({ page }) => {
    test.setTimeout(120_000);
    const r = await measureMix(page);
    if (process.env.LVE_WRITE_MIX) { mkdirSync('docs', { recursive: true }); writeFileSync('docs/AUDIO-MIX-measured.md', `${formatMix(r)}\n\nStres (semua efek serentak, master 100 · efek 100): puncak ${r.stress.peak.toFixed(1)} dBFS, suara aktif ${r.stress.voices}.\nDucking bus musik: normal ${r.duck.normal.toFixed(2)}, jeda/dialog ${r.duck.paused.toFixed(2)}, fanfare ${r.duck.stinger.toFixed(2)}, keduanya ${r.duck.both.toFixed(2)}.\n`); }
    const sfx = Object.entries(r.sfx), span = sfx.map(([, v]) => v.span);
    // 1. Tidak ada efek yang jauh lebih keras/pelan: selisih RMS-bunyi ≤ 4,5 dB; puncak tidak mendekati klip.
    expect(Math.max(...span) - Math.min(...span), JSON.stringify(r.sfx)).toBeLessThanOrEqual(4.5);
    for (const [id, v] of sfx) { expect(v.peak, `${id} puncak`).toBeLessThan(-12); expect(v.peak, `${id} puncak terlalu pelan`).toBeGreaterThan(-30); }
    // 2. Efek sesekali (bukan tembakan/kena/zombie kalah yang berulang) berselisih ≤ 2 dB.
    const rare = sfx.filter(([id]) => !['plant_attack', 'projectile_hit', 'zombie_defeat', 'guard_launch'].includes(id)).map(([, v]) => v.span);
    expect(Math.max(...rare) - Math.min(...rare)).toBeLessThanOrEqual(2);
    // 3. Efek yang sering berulang tidak lebih keras daripada efek sesekali.
    for (const id of ['plant_attack', 'projectile_hit']) expect(r.sfx[id]!.span, id).toBeLessThanOrEqual(Math.min(...rare) + 0.1);
    // 4. Musik: semua lagu (termasuk bos) dalam 3 dB satu sama lain dan lebih pelan daripada efek.
    const mw = Object.values(r.music).map((v) => v.win);
    expect(Math.max(...mw) - Math.min(...mw)).toBeLessThanOrEqual(3);
    expect(Math.max(...mw), 'musik harus lebih pelan dari efek sesekali').toBeLessThan(Math.min(...rare) - 2);
    // 5. Pembatas: semua efek serentak pada volume penuh tidak klip; suara dibatasi.
    expect(r.stress.peak).toBeLessThan(-1);
    expect(r.stress.voices).toBeGreaterThan(0); expect(r.stress.voices).toBeLessThanOrEqual(14);
    // 6. Ducking: dialog/jeda −12 dB (×0,25), fanfare −6 dB (×0,5), keduanya mengambil yang terkecil; kembali normal.
    expect(r.duck.paused).toBeCloseTo(0.25, 2); expect(r.duck.stinger).toBeCloseTo(0.5, 2); expect(r.duck.both).toBeCloseTo(0.25, 2); expect(r.duck.normal).toBeCloseTo(1, 2);
  });
});
