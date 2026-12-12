import type { GameSession } from '../../game/session';
import { h } from './dom';

type Lockable = ScreenOrientation & { lock?: (o: 'landscape') => Promise<void> };

/** Jeda saat perangkat sentuh portrait; coba kunci landscape. Mengembalikan fungsi cleanup. */
export function guardOrientation(root: HTMLElement, session: GameSession): () => void {
  const portrait = window.matchMedia?.('(orientation: portrait) and (pointer: coarse)');
  if (!portrait) return () => {};
  const overlay = h('div', { class: 'rotate', role: 'alert' }, h('span', { class: 'rotate__icon', 'aria-hidden': 'true' }, '📱↻'), h('p', {}, 'Putar HP-mu ke mode lanskap'));
  let pausedByUs = false;
  // Dialog lain bisa melanjutkan game saat masih portrait, jadi diperiksa ulang tiap perubahan.
  const hold = () => {
    if (portrait.matches && !session.state.paused) { pausedByUs = true; session.setPaused(true); }
  };
  const sync = () => {
    if (portrait.matches) { document.body.append(overlay); hold(); return; }
    overlay.remove();
    const dialogOpen = document.getElementById('app')?.hasAttribute('inert');
    if (pausedByUs && !dialogOpen) session.setPaused(false);
    pausedByUs = false;
  };
  session.on('change', hold);
  session.on('frame', hold);
  portrait.addEventListener('change', sync);

  // Kunci orientasi umumnya hanya diizinkan dalam fullscreen dan setelah sentuhan.
  const lock = async () => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      await (screen.orientation as Lockable | undefined)?.lock?.('landscape');
    } catch { /* tidak didukung: overlay tetap bekerja */ }
  };
  root.addEventListener('pointerup', lock, { once: true });
  sync();
  return () => {
    portrait.removeEventListener('change', sync);
    root.removeEventListener('pointerup', lock);
    overlay.remove();
    try { screen.orientation?.unlock?.(); } catch { /* abaikan */ }
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };
}
