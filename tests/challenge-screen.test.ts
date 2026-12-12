import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../src/game/art/sprites', () => ({ spriteDataUrl: () => 'data:image/png;base64,AAAA' }));

import { challengeScreen } from '../src/app/screens/challenge';
import { cardsScreen } from '../src/app/screens/cards';
import { titleScreen } from '../src/app/screens/title';
import { buildShell } from '../src/app/shell';
import type { AppCtx } from '../src/app/router';
import { CHALLENGES, challengeLevel } from '../src/game/data/challenges';
import { LEVELS } from '../src/game/data/levels';
import { PROGRESS_KEY } from '../src/app/progress';

beforeEach(() => { document.body.innerHTML = '<div id="app"></div>'; });

function mk(progress?: object) {
  const mem = new Map<string, string>();
  if (progress) mem.set(PROGRESS_KEY, JSON.stringify(progress));
  const kv = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  const shell = buildShell(document.getElementById('app')!, undefined, kv as never);
  const calls: string[] = [];
  const ctx: AppCtx = { shell, go: (n) => calls.push(n), pick: (l) => calls.push(`pick:${l.id}`), play: (r) => calls.push(`play:${r.level.id}`) };
  return { ctx, calls };
}
const ch1 = Object.fromEntries(LEVELS.filter((l) => l.chapter === 1).map((l) => [l.id, { stars: 1 }]));

describe('layar Challenge (Stage 09 A)', () => {
  it('menu judul membuka Challenge (bukan lagi "Segera")', () => {
    const { ctx, calls } = mk();
    const el = titleScreen(ctx).el; document.body.append(el);
    const b = Array.from(el.querySelectorAll<HTMLButtonElement>('.menu button')).find((x) => x.textContent?.includes('Challenge'))!;
    expect(b.disabled).toBe(false); b.click(); expect(calls).toEqual(['challenge']);
  });
  it('sebelum Bab 1 selesai semua tantangan terkunci dengan petunjuk; tombol nonaktif dan berlabel', () => {
    const { ctx } = mk();
    const el = challengeScreen(ctx).el; document.body.append(el);
    const cards = Array.from(el.querySelectorAll<HTMLButtonElement>('button[data-challenge]'));
    expect(cards).toHaveLength(CHALLENGES.length);
    for (const c of cards) { expect(c.disabled).toBe(true); expect(c.dataset.status).toBe('locked'); expect(c.getAttribute('aria-label')).toMatch(/Terkunci.*Bab 1/); }
    expect(el.querySelector('h2')!.textContent).toBe('Challenge');
  });
  it('setelah Bab 1: hanya tantangan 1 terbuka; klik membuka briefing lalu memilih kartu; semua kartu berlabel aria', () => {
    const { ctx, calls } = mk({ v: 1, levels: ch1 });
    const el = challengeScreen(ctx).el; document.body.append(el);
    const cards = Array.from(el.querySelectorAll<HTMLButtonElement>('button[data-challenge]'));
    expect(cards.map((c) => c.dataset.status)).toEqual(['open', ...CHALLENGES.slice(1).map(() => 'locked')]);
    for (const c of cards) expect(c.getAttribute('aria-label')).toMatch(/^Tantangan \d+ /);
    cards[0]!.click();
    const dlg = Array.from(document.querySelectorAll('[role=dialog]')).find((d) => d.textContent?.includes('Tantangan 1'))!;
    expect(dlg.textContent).toContain('Aturan khusus'); expect(dlg.textContent).toContain('Bintang'); expect(dlg.textContent).toContain('Wak We');
    Array.from(dlg.querySelectorAll('button')).find((b) => /kartu/i.test(b.textContent ?? '') && b.textContent !== 'Batal')!.click();
    expect(calls).toEqual(['pick:C-c1']);
  });
  it('tantangan selesai ditandai dan membuka berikutnya; bintang ditampilkan', () => {
    const { ctx } = mk({ v: 1, levels: ch1, challenges: { c1: { stars: 2, best: 90 } } });
    const el = challengeScreen(ctx).el; document.body.append(el);
    const cards = Array.from(el.querySelectorAll<HTMLButtonElement>('button[data-challenge]'));
    expect(cards[0]!.dataset.status).toBe('done'); expect(cards[0]!.getAttribute('aria-label')).toContain('2 bintang');
    expect(cards[1]!.dataset.status).toBe('open'); expect(cards[2]!.dataset.status).toBe('locked');
  });
  it('layar kartu: kartu tetap tidak bisa diganti; kartu bebas bisa dipilih; tombol kembali ke Challenge', () => {
    const { ctx, calls } = mk();
    const fixed = CHALLENGES.find((c) => c.cards.fixed)!;
    const e1 = cardsScreen(ctx, challengeLevel(fixed)).el; document.body.append(e1);
    const picks = Array.from(e1.querySelectorAll<HTMLButtonElement>('.pick'));
    expect(picks).toHaveLength(fixed.cards.list.length);
    picks.forEach((p) => expect(p.getAttribute('aria-pressed')).toBe('true'));
    picks[0]!.click(); expect(picks[0]!.getAttribute('aria-pressed')).toBe('true');
    (e1.querySelector('.cards__start') as HTMLButtonElement).click();
    expect(calls.at(-1)).toBe(`play:C-${fixed.id}`);
    e1.querySelector<HTMLButtonElement>('.page__head button')!.click(); expect(calls.at(-1)).toBe('challenge');
    document.body.innerHTML = '<div id="app"></div>';
    const free = CHALLENGES.find((c) => !c.cards.fixed)!;
    const e2 = cardsScreen(mk().ctx, challengeLevel(free)).el; document.body.append(e2);
    const p2 = Array.from(e2.querySelectorAll<HTMLButtonElement>('.pick'));
    const on = p2.filter((p) => p.getAttribute('aria-pressed') === 'true');
    expect(on).toHaveLength(free.cards.max);
    on[on.length - 1]!.click(); expect(p2.filter((p) => p.getAttribute('aria-pressed') === 'true')).toHaveLength(free.cards.max - 1);
  });
});
