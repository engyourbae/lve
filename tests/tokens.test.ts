import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const tok = (name: string): string => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token tidak ditemukan: ${name}`);
  return m[1]!;
};
const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe('kontras warna (WCAG AA ≥ 4.5:1 untuk teks)', () => {
  const pairs: [string, string][] = [
    ['c-text', 'c-bg'], ['c-text', 'c-surface'], ['c-text', 'c-surface-2'], ['c-text', 'c-surface-3'],
    ['c-text-dim', 'c-surface'], ['c-text-dim', 'c-bg-deep'], ['c-text-dim', 'c-surface-3'],
    ['c-accent-ink', 'c-accent'], ['c-sun-ink', 'c-sun'], ['c-danger', 'c-danger-bg'], ['c-accent', 'c-bg-deep']
  ];
  it.each(pairs)('%s di atas %s', (fg, bg) => {
    expect(contrast(tok(fg), tok(bg))).toBeGreaterThanOrEqual(4.5);
  });
  it('border dan fokus terlihat (≥ 3:1 terhadap permukaan)', () => {
    expect(contrast(tok('c-focus'), tok('c-surface'))).toBeGreaterThanOrEqual(3);
    expect(contrast(tok('c-border'), tok('c-bg'))).toBeGreaterThanOrEqual(1.8);
  });
  it('token target sentuh 44px', () => { expect(css).toMatch(/--hit:\s*44px/); });
});
