import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Audit kredit & lisensi (Stage 09 B): tidak ada aset/dependensi produksi yang tidak tercatat di docs/ASSET-REGISTER.md. */
const register = readFileSync('docs/ASSET-REGISTER.md', 'utf8');
const walk = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; }) : []);

describe('audit aset (Stage 09 B)', () => {
  it('setiap berkas di public/ tercatat (path persis atau foldernya)', () => {
    for (const f of walk('public').map((p) => relative('public', p).replace(/\\/g, '/'))) {
      const dirs = f.split('/').slice(0, -1).map((_, i, a) => `public/${a.slice(0, i + 1).join('/')}/`);
      const covered = register.includes(`public/${f}`) || dirs.some((d) => register.includes(d));
      expect(covered, `public/${f} belum ada di ASSET-REGISTER.md`).toBe(true);
    }
  });
  it('berkas audio sungguhan (bila nanti ditambahkan) wajib dicatat satu per satu beserta lisensinya', () => {
    for (const f of walk('public/audio').filter((p) => /\.(mp3|ogg|wav|m4a|webm)$/i.test(p))) expect(register, `${f} tanpa catatan lisensi`).toContain(f.split(/[\\/]/).pop()!);
  });
  it('PNG di public/art/ (bila ada) tercatat sebagai sistem PNG opsional; tidak ada gambar tak dikenal di public/', () => {
    for (const f of walk('public').filter((p) => /\.(png|jpe?g|gif|webp|svg)$/i.test(p))) {
      const rel = relative('public', f).replace(/\\/g, '/');
      expect(/^(icons|branding|art)\//.test(rel) || rel === 'favicon.svg', `${rel} di lokasi yang tidak diaudit`).toBe(true);
    }
  });
  it('tidak ada URL eksternal di sumber selain yang diizinkan (tanpa CDN, font web, atau analitik)', () => {
    const allowed = [/^https?:\/\/www\.w3\.org\//, /^https:\/\/engyourbae\.github\.io\/lve\//];
    const files = [...walk('src'), 'index.html', 'vite.config.ts'];
    for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/https?:\/\/[^\s"'`)<>]+/g)) expect(allowed.some((r) => r.test(m[0])), `${f}: URL eksternal ${m[0]}`).toBe(true);
  });
  it('tanpa @font-face / font web: UI memakai tumpukan font sistem', () => {
    for (const f of walk('src/styles')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/@font-face|@import\s+url/);
  });
  it('dependensi produksi berlisensi permisif dan tercatat di register', () => {
    const deps = Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies ?? {});
    expect(deps.length).toBeGreaterThan(0);
    const ok = new Set(['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0']);
    for (const d of deps) {
      expect(register.toLowerCase(), `${d} belum tercatat di ASSET-REGISTER.md`).toContain(d.toLowerCase());
      const pj = join('node_modules', d, 'package.json');
      if (existsSync(pj)) expect(ok.has(JSON.parse(readFileSync(pj, 'utf8')).license), `lisensi ${d}`).toBe(true);
    }
  });
  it('ikon PWA ada dengan ukuran sesuai manifest (192, 512, maskable 512, apple-touch 180)', () => {
    const dim = (f: string) => { const b = readFileSync(f); expect(b.subarray(1, 4).toString()).toBe('PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    expect(dim('public/icons/icon-192.png')).toEqual([192, 192]); expect(dim('public/icons/icon-512.png')).toEqual([512, 512]);
    expect(dim('public/icons/maskable-512.png')).toEqual([512, 512]); expect(dim('public/icons/apple-touch-icon.png')).toEqual([180, 180]);
  });
  it('kredit di layar memuat pemilik logo dan hak cipta', () => {
    expect(register).toContain('engyourbae'); expect(readFileSync('src/game/data/config.ts', 'utf8')).toContain('© 2026 engyourbae');
  });
});
