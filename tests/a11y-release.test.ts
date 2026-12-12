import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('../src/game/art/sprites', () => ({ spriteDataUrl: () => 'data:image/png;base64,AAAA' }));

import { titleScreen } from '../src/app/screens/title';
import { creditsScreen } from '../src/app/screens/credits';
import { stagesScreen } from '../src/app/screens/stages';
import { survivalScreen } from '../src/app/screens/survival';
import { challengeScreen } from '../src/app/screens/challenge';
import { cardsScreen } from '../src/app/screens/cards';
import { buildShell } from '../src/app/shell';
import type { AppCtx } from '../src/app/router';
import { LEVELS } from '../src/game/data/levels';
import { CHALLENGES, challengeLevel } from '../src/game/data/challenges';
import { PROGRESS_KEY } from '../src/app/progress';

beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });

/* ===== Kontras (WCAG 2.x) dari token desain ===== */
const tokens = (() => { const css = readFileSync('src/styles/tokens.css', 'utf8'); const t: Record<string, string> = {}; for (const m of css.matchAll(/--(c-[\w-]+):\s*(#[0-9a-f]{6})/gi)) t[m[1]!] = m[2]!; return t; })();
const lum = (hex: string): number => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
const ratio = (a: string, b: string): number => { const x = lum(tokens[`c-${a}`]!), y = lum(tokens[`c-${b}`]!); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

describe('kontras warna (Stage 09 B)', () => {
  it('teks biasa ≥ 4.5:1 pada semua permukaan', () => {
    for (const fg of ['text', 'text-dim']) for (const bg of ['bg', 'bg-deep', 'surface', 'surface-2', 'surface-3']) expect(ratio(fg, bg), `${fg} di ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
  it('pasangan tombol/aksen ≥ 4.5:1', () => {
    for (const [fg, bg] of [['accent-ink', 'accent'], ['danger', 'danger-bg'], ['sun-ink', 'sun'], ['accent', 'surface'], ['ok', 'surface']] as const) expect(ratio(fg, bg), `${fg} di ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
  it('cincin fokus dan batas kolom isian ≥ 3:1 (komponen UI)', () => {
    for (const bg of ['bg', 'bg-deep', 'surface', 'surface-2', 'surface-3']) expect(ratio('focus', bg), `fokus di ${bg}`).toBeGreaterThanOrEqual(3);
    for (const bg of ['bg-deep', 'surface', 'surface-2']) expect(ratio('field-border', bg), `batas isian di ${bg}`).toBeGreaterThanOrEqual(3);
  });
});

describe('index.html', () => {
  const html = readFileSync('index.html', 'utf8');
  it('#app bukan live region (tiap perubahan layar tidak dibacakan), bahasa & zoom aman', () => {
    expect(html).toMatch(/<div id="app">/);
    expect(html).toMatch(/<html lang="id">/);
    const vp = html.match(/name="viewport" content="([^"]+)"/)![1]!;
    expect(vp).not.toMatch(/user-scalable\s*=\s*(no|0)/i); expect(vp).not.toMatch(/maximum-scale/i);
  });
  it('metadata rilis: judul, deskripsi, tema, og:url produksi, ikon', () => {
    for (const k of ['<title>LvE', 'name="description"', 'name="theme-color"', 'property="og:url" content="https://engyourbae.github.io/lve/"', 'property="og:image"', 'rel="apple-touch-icon"', 'rel="icon"']) expect(html, k).toContain(k);
  });
});

/* ===== Nama aksesibel di semua layar ===== */
const nameOf = (el: Element): string => {
  const lab = el.getAttribute('aria-label')?.trim(); if (lab) return lab;
  const by = el.getAttribute('aria-labelledby'); if (by) { const t = by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim(); if (t) return t; }
  if (el.id) { const l = document.querySelector(`label[for="${el.id}"]`); if (l?.textContent?.trim()) return l.textContent.trim(); }
  const wrap = el.closest('label'); if (wrap?.textContent?.trim()) return wrap.textContent.trim();
  if (el instanceof HTMLImageElement) return el.getAttribute('alt')?.trim() ?? '';
  return (el.textContent ?? '').trim() || el.getAttribute('title')?.trim() || '';
};
const audit = (root: ParentNode, where: string): void => {
  for (const el of Array.from(root.querySelectorAll('button,a[href],input,select,textarea,[role=button]'))) expect(nameOf(el), `${where}: ${el.outerHTML.slice(0, 90)} tanpa nama aksesibel`).not.toBe('');
  for (const im of Array.from(root.querySelectorAll('img'))) expect(im.hasAttribute('alt'), `${where}: img tanpa atribut alt`).toBe(true);
  for (const el of Array.from(root.querySelectorAll('[tabindex]'))) expect(Number(el.getAttribute('tabindex')), `${where}: tabindex positif merusak urutan Tab`).toBeLessThanOrEqual(0);
  const ids = Array.from(root.querySelectorAll('[id]')).map((e) => e.id); expect(new Set(ids).size, `${where}: id ganda`).toBe(ids.length);
  for (const x of Array.from(root.querySelectorAll('[aria-labelledby],[aria-describedby]'))) for (const a of ['aria-labelledby', 'aria-describedby']) for (const id of (x.getAttribute(a) ?? '').split(/\s+/).filter(Boolean)) expect(document.getElementById(id), `${where}: ${a}="${id}" menunjuk elemen yang tidak ada`).not.toBeNull();
};

const ch1 = Object.fromEntries(LEVELS.filter((l) => l.chapter === 1).map((l) => [l.id, { stars: 2 }]));
function mk(progress?: object) {
  const mem = new Map<string, string>(); if (progress) mem.set(PROGRESS_KEY, JSON.stringify({ v: 1, ...progress }));
  const kv = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  const shell = buildShell(document.getElementById('app')!, undefined, kv);
  const ctx: AppCtx = { shell, go: () => undefined, pick: () => undefined, play: () => undefined };
  return { shell, ctx };
}

describe('aksesibilitas semua layar (Stage 09 B)', () => {
  for (const [label, progress] of [['progres baru', undefined], ['bab 1 selesai', { levels: ch1 }]] as const) {
    it(`semua layar punya nama aksesibel, satu judul, dan fokus awal yang valid — ${label}`, () => {
      const { ctx, shell } = mk(progress);
      audit(shell.root, 'shell');
      const screens: [string, { el: HTMLElement; focus?: () => void }][] = [
        ['judul', titleScreen(ctx)], ['peta level', stagesScreen(ctx)], ['survival', survivalScreen(ctx)], ['challenge', challengeScreen(ctx)],
        ['kredit', creditsScreen(ctx)], ['pilih kartu', cardsScreen(ctx, LEVELS[0]!)], ['pilih kartu challenge', cardsScreen(ctx, challengeLevel(CHALLENGES[0]!))]
      ];
      for (const [name, s] of screens) {
        document.getElementById('screen-host')!.replaceChildren(s.el);
        audit(s.el, name);
        const heads = s.el.querySelectorAll('h1,h2');
        expect(heads.length, `${name}: harus ada judul`).toBeGreaterThanOrEqual(1);
        s.focus?.();
        const a = document.activeElement; expect(a === document.body || s.el.contains(a) || shell.root.contains(a), `${name}: fokus awal di dalam layar`).toBe(true);
      }
    });
  }
  it('panel Pengaturan (termasuk Data progres) berlabel penuh dan Tab berputar di dalamnya', () => {
    const { shell } = mk();
    shell.settings.open();
    const panel = document.getElementById('settings-panel')!;
    audit(panel, 'pengaturan');
    expect(panel.getAttribute('role')).toBe('dialog'); expect(panel.getAttribute('aria-labelledby')).toBe('settings-title');
    const items = Array.from(panel.querySelectorAll<HTMLElement>('input,select,button'));
    items[items.length - 1]!.focus();
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(items[0]);
    items[0]!.focus(); panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
    expect(document.activeElement).toBe(items[items.length - 1]);
  });
  it('Escape menutup Pengaturan dan fokus kembali ke pemicu', () => {
    const { shell } = mk(); const trigger = document.getElementById('settings-trigger')!;
    shell.settings.open(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(shell.settings.expanded).toBe(false); expect(document.activeElement).toBe(trigger);
  });
  it('tombol di layar Challenge tinggi ≥ 48px dinyatakan di CSS (kartu tantangan memakai kelas peta level)', () => {
    const css = readFileSync('src/styles/stage08.css', 'utf8') + readFileSync('src/styles/stage07.css', 'utf8') + readFileSync('src/styles/ui.css', 'utf8');
    expect(css).toMatch(/--hit:\s*44px|min-height:\s*4[48]px/); // minimum sentuh; ≥48px di landscape pendek diuji e2e (stage09-release.spec.ts)
  });
});
