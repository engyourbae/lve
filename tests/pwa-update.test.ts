import { describe, it, expect, vi } from 'vitest';
import { createUpdatePrompter } from '../src/app/updatePrompter';

const mk = (canInterrupt: () => boolean) => {
  const asks: { apply: () => void; later: () => void }[] = [];
  const info = vi.fn(); const timers: (() => void)[] = [];
  const p = createUpdatePrompter({ ask: (apply, later) => asks.push({ apply, later }), info }, canInterrupt, (fn) => timers.push(fn));
  return { p, asks, info, timers };
};

describe('pembaruan PWA (Stage 09 B)', () => {
  it('versi baru → bertanya ke pemain; "Muat ulang" menjalankan pembaruan sekali', () => {
    const { p, asks } = mk(() => true); const apply = vi.fn();
    p.needRefresh(apply);
    expect(asks).toHaveLength(1); expect(apply).not.toHaveBeenCalled(); // tidak otomatis
    asks[0]!.apply(); expect(apply).toHaveBeenCalledOnce();
  });
  it('tidak menyela permainan: ditunda sampai boleh, lalu bertanya sekali', () => {
    let playing = true;
    const { p, asks, timers } = mk(() => !playing);
    p.needRefresh(vi.fn());
    expect(asks).toHaveLength(0); expect(timers).toHaveLength(1);
    timers.shift()!(); expect(asks).toHaveLength(0); expect(timers).toHaveLength(1); // masih bermain → jadwalkan ulang
    playing = false; timers.shift()!();
    expect(asks).toHaveLength(1); expect(timers).toHaveLength(0);
  });
  it('"Nanti" menunda tanpa menjalankan pembaruan; panggilan berulang saat dialog terbuka tidak menggandakan dialog', () => {
    const { p, asks } = mk(() => true); const apply = vi.fn();
    p.needRefresh(apply); p.needRefresh(apply);
    expect(asks).toHaveLength(1);
    asks[0]!.later(); expect(apply).not.toHaveBeenCalled();
    p.needRefresh(apply); expect(asks).toHaveLength(2); // versi lebih baru lagi → boleh bertanya lagi
  });
  it('offline siap → pesan info', () => {
    const { p, info } = mk(() => true); p.offlineReady();
    expect(info).toHaveBeenCalledWith(expect.stringContaining('tanpa internet'));
  });
});
