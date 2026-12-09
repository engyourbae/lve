import { describe, it, expect } from 'vitest';
import { PLANTS } from '../src/game/data/plants';
import { ZOMBIES } from '../src/game/data/zombies';
import { STAGES, ENVIRONMENTS } from '../src/game/data/stages';
import { SPRITE_SIZE } from '../src/game/data/visual';

describe('data visual', () => {
  it('roster tanaman sesuai master prompt (10, termasuk Luti\'o)', () => {
    expect(PLANTS.map((p) => p.name)).toEqual(['SuryaSprout', 'BaraBiji', 'PakuPerisai', 'EmbunMadu', 'AkarJerat', 'PetirPandan', 'MeriamNangka', 'KabutMelati', 'RotanRanger', "Luti'o"]);
  });
  it('roster zombie sesuai master prompt (12)', () => {
    expect(ZOMBIES.map((z) => z.name)).toEqual(['Abdul', 'Udin', 'Budi', 'Joko', 'Siti', 'Roni', 'Dedi', 'Agus', 'Tono', 'Pak RT', 'Bang Jago', 'Bos Kampung']);
  });
  it('id unik dan hitbox berada di dalam kanvas sprite', () => {
    for (const list of [PLANTS, ZOMBIES] as const) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
      for (const d of list) {
        const { x, y, w, h } = d.hitbox;
        expect(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= SPRITE_SIZE && y + h <= SPRITE_SIZE, d.id).toBe(true);
        expect(d.anim.period).toBeGreaterThan(0);
      }
    }
  });
  it('setiap tanaman punya deskripsi, kategori, peran, dan angka provisional positif', () => {
    for (const p of PLANTS) {
      expect(p.description.length).toBeGreaterThan(10);
      expect(p.category && p.role).toBeTruthy();
      expect(p.provisionalCost).toBeGreaterThan(0);
      expect(p.provisionalCooldown).toBeGreaterThan(0);
    }
    const lutio = PLANTS.find((p) => p.id === 'lutio')!;
    expect(PLANTS.every((p) => p.provisionalCost <= lutio.provisionalCost)).toBe(true);
    expect(PLANTS.every((p) => p.provisionalCooldown <= lutio.provisionalCooldown)).toBe(true);
  });
  it('zombie punya kelemahan dan skala tampilan', () => {
    for (const z of ZOMBIES) { expect(z.weakness.length).toBeGreaterThan(8); expect(z.displayScale).toBeGreaterThan(0); }
  });
  it('7 lingkungan sesuai master prompt, tiap lingkungan punya efek yang dijelaskan', () => {
    expect(ENVIRONMENTS).toHaveLength(7);
    expect(STAGES).toHaveLength(7);
    for (const e of ENVIRONMENTS) expect(e.effects.length).toBeGreaterThan(0);
    expect(STAGES.every((s) => s.previewZombies.length === 3)).toBe(true);
  });
});
