import { button, h } from './dom';
import { icon, type IconName } from './icons';

export interface DialogAction { label: string; kind?: 'primary' | 'danger' | 'ghost'; onClick?: () => void; keepOpen?: boolean; autofocus?: boolean; /** Ikon dekoratif di depan label (V5). */ icon?: IconName }
export interface DialogOptions {
  title: string; body: HTMLElement | string; actions: DialogAction[]; variant?: string; dismissible?: boolean; onClose?: () => void; /** Dipanggil hanya saat ditutup lewat Escape / klik luar (bukan tombol aksi). R1: konfirmasi di dalam Jeda kembali ke menu Jeda. */ onDismiss?: () => void; /** Ikon dekoratif di kepala dialog (V5). */ icon?: IconName;
}
export interface DialogHandle { close(): void; root: HTMLElement }

const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
let uid = 0;

/** Dialog modal aksesibel: aria-modal, fokus terkunci, Escape, fokus kembali, latar di-inert. */
export function openDialog(o: DialogOptions): DialogHandle {
  const id = `dlg-${++uid}`;
  const prev = document.activeElement as HTMLElement | null;
  const appEl = document.getElementById('app');
  const body = typeof o.body === 'string' ? h('p', {}, o.body) : o.body;
  const box = h('div', { class: `dialog ${o.variant ? `dialog--${o.variant}` : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `${id}-t`, tabindex: '-1' },
    h('div', { class: 'dialog__head' }, o.icon ? icon(o.icon) : null, h('h2', { class: 'dialog__title', id: `${id}-t` }, o.title)),
    h('div', { class: 'dialog__body' }, body));
  const overlay = h('div', { class: 'overlay' }, box);
  let closed = false;

  const close = () => {
    if (closed) return; closed = true;
    document.removeEventListener('keydown', onKey, true);
    overlay.remove();
    appEl?.removeAttribute('inert');
    if (prev && document.contains(prev)) prev.focus();
    o.onClose?.();
  };
  const actions = h('div', { class: 'dialog__actions' });
  let first: HTMLElement | null = null;
  for (const a of o.actions) {
    const b = button(a.label, () => { if (!a.keepOpen) close(); a.onClick?.(); }, a.kind === 'primary' ? 'btn--primary' : a.kind === 'danger' ? 'btn--danger' : a.kind === 'ghost' ? 'btn--ghost' : '');
    if (a.icon) b.prepend(icon(a.icon));
    if (a.autofocus && !first) first = b;
    actions.append(b);
  }
  box.append(actions);

  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape' && o.dismissible !== false) { e.preventDefault(); e.stopPropagation(); close(); o.onDismiss?.(); return; }
    if (e.key !== 'Tab') return;
    const items = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) { e.preventDefault(); return; }
    const f = items[0]!, l = items[items.length - 1]!;
    if (e.shiftKey && (document.activeElement === f || document.activeElement === box)) { e.preventDefault(); l.focus(); }
    else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); }
  }
  document.addEventListener('keydown', onKey, true);
  if (o.dismissible !== false) overlay.addEventListener('pointerdown', (e) => { if (e.target === overlay) { close(); o.onDismiss?.(); } });

  document.body.append(overlay);
  appEl?.setAttribute('inert', '');
  (first ?? box.querySelector<HTMLElement>(FOCUSABLE) ?? box).focus();
  return { close, root: overlay };
}

export function confirmDialog(o: { title: string; message: string; confirmLabel: string; cancelLabel?: string; danger?: boolean; onConfirm: () => void; onCancel?: () => void }): DialogHandle {
  return openDialog({
    title: o.title, body: o.message, onDismiss: o.onCancel,
    actions: [
      { label: o.cancelLabel ?? 'Batal', kind: 'ghost', autofocus: true, onClick: o.onCancel },
      { label: o.confirmLabel, kind: o.danger ? 'danger' : 'primary', onClick: o.onConfirm }
    ]
  });
}
