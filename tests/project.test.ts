import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import config, { BASE_PATH } from '../vite.config';
import { APP_INFO } from '../src/game/data/config';

const abs = (p: string) => resolve(process.cwd(), p);
const read = (p: string) => readFileSync(abs(p), 'utf8');

describe('konfigurasi proyek', () => {
  it('Vite base = /lve/', () => {
    expect(BASE_PATH).toBe('/lve/');
    expect(config.base).toBe('/lve/');
  });
  it('identitas & copyright sesuai', () => {
    expect(APP_INFO.copyright).toBe('© 2026 engyourbae');
    expect(APP_INFO.productionUrl).toBe('https://engyourbae.github.io/lve/');
  });
  it('dependency dipin eksak (tanpa ^ / ~)', () => {
    const pkg = JSON.parse(read('package.json'));
    for (const group of [pkg.dependencies, pkg.devDependencies]) {
      for (const [name, ver] of Object.entries<string>(group)) {
        expect(ver, name).toMatch(/^\d+\.\d+\.\d+$/);
      }
    }
  });
  it('ikon PWA dan favicon ada', () => {
    for (const f of ['public/favicon.svg', 'public/icons/icon-192.png', 'public/icons/icon-512.png', 'public/icons/maskable-512.png']) {
      expect(existsSync(abs(f)), f).toBe(true);
    }
  });
  it('logo engyourbae tidak berubah', () => {
    const buf = readFileSync(abs('public/branding/engyourbae-logo-original.png'));
    expect(createHash('sha256').update(buf).digest('hex')).toBe('c79a3124d6ee43b04a1df60827f679fb77a69e96a1dc98d27a00dd65287b881d');
  });
  it('manifest audio valid JSON dengan kunci event stabil', () => {
    const m = JSON.parse(read('public/audio/manifest.json'));
    expect(Object.keys(m.sfx)).toContain('luti_o_ultimate');
    expect(Object.keys(m.music)).toContain('boss');
  });
  it('semua prompt 00–10 ada', () => {
    for (const n of ['00-GLOBAL-RULES', '01-FOUNDATION', '02-ART-UI', '03-CORE-SIMULATION', '04-PLANTS', '05-ZOMBIES-AI', '06-LEVELS-PROGRESSION', '07-AUDIO-FX', '08-PWA-PERSISTENCE', '09-QA-BALANCING', '10-POLISH-RELEASE']) {
      expect(statSync(abs(`prompts/${n}.md`)).size, n).toBeGreaterThan(0);
    }
  });
});
