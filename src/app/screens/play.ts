import type Phaser from 'phaser';
import { PLANTS, type PlantId } from '../../game/data/plants';
import type { StageDef } from '../../game/data/stages';
import { PreviewBridge } from '../../game/bridge';
import { spriteDataUrl } from '../../game/art/sprites';
import type { AppCtx, ScreenInstance } from '../router';
import { button, h, img } from '../ui/dom';
import { confirmDialog, openDialog } from '../ui/dialog';
import { PlantCard } from '../ui/PlantCard';
import { Toast } from '../ui/Toast';

/** Nilai Sun hanya untuk pratinjau UI (bukan ekonomi sungguhan; Stage 03). */
export const PREVIEW_SUN = 200;
let tutorialSeen = false;

const TUTORIAL = [
  { art: 'suryasprout', title: 'Kumpulkan Sun', text: 'Sun adalah energi untuk membeli tanaman. Penghitungnya ada di kiri atas.' },
  { art: 'barabiji', title: 'Pilih kartu tanaman', text: 'Sentuh atau klik kartu di bagian bawah, atau tekan angka 1–0. Petak hijau berarti boleh ditanami, merah berarti terisi.' },
  { art: 'abdul', title: 'Zombie datang dari kanan', text: 'Zombie berjalan di lajurnya menuju rumah Wak We di kiri. Tahan mereka sebelum sampai.' },
  { art: 'lutio', title: "Luti'o, penjaga ultimate", text: 'Kuat tetapi mahal dan lama siap kembali. Gunakan dengan bijak.' }
] as const;

export function showTutorial(onDone?: () => void): void {
  let i = 0;
  const art = h('div', { class: 'step-art' });
  const text = h('p', {});
  const dots = h('p', { class: 'settings__note', 'aria-live': 'polite' });
  const body = h('div', { style: 'display:grid;gap:12px' }, art, text, dots);
  const render = () => {
    const s = TUTORIAL[i]!;
    art.replaceChildren(img(spriteDataUrl(s.art === 'abdul' ? 'zombie' : 'plant', s.art), ''));
    text.textContent = s.text;
    dots.textContent = `Langkah ${i + 1} dari ${TUTORIAL.length}: ${s.title}`;
  };
  render();
  const dlg = openDialog({
    title: 'Cara Bermain', body, onClose: onDone,
    actions: [
      { label: 'Lewati', kind: 'ghost' },
      { label: 'Kembali', keepOpen: true, onClick: () => { i = Math.max(0, i - 1); render(); } },
      { label: 'Lanjut', kind: 'primary', keepOpen: true, autofocus: true, onClick: () => { if (i >= TUTORIAL.length - 1) dlg.close(); else { i++; render(); } } }
    ]
  });
}

function resultDialog(kind: 'victory' | 'defeat', onRetry: () => void, onExit: () => void): void {
  const dl = h('dl', { class: 'stat-grid' });
  for (const [k, v] of [['Zombie dikalahkan', '—'], ['Sun terkumpul', '—'], ['Waktu', '—']] as const) dl.append(h('dt', {}, k), h('dd', {}, v));
  const win = kind === 'victory';
  openDialog({
    title: win ? 'Kebun Aman! (pratinjau)' : 'Rumah Tertembus (pratinjau)', variant: kind,
    body: h('div', { style: 'display:grid;gap:12px' },
      h('div', { class: 'step-art' }, img(spriteDataUrl(win ? 'plant' : 'zombie', win ? 'lutio' : 'abdul'), '')),
      h('p', {}, win ? 'Semua gelombang berhasil ditahan.' : 'Zombie lolos ke rumah. Perkuat lajur yang jebol dan coba lagi.'),
      dl, h('p', { class: 'settings__note' }, 'Panel pratinjau UI: hasil nyata tersedia setelah gameplay (Stage 03).')),
    actions: [{ label: 'Ke menu', kind: 'ghost', onClick: onExit }, { label: 'Ulangi', kind: 'primary', autofocus: true, onClick: onRetry }]
  });
}

export function playScreen(ctx: AppCtx, stage: StageDef): ScreenInstance {
  const store = ctx.shell.store;
  const bridge = new PreviewBridge({ stage, selectedPlant: null, reducedMotion: store.get().reducedMotion, screenShake: store.get().screenShake, paused: false });
  const offStore = store.subscribe((s) => bridge.patch({ reducedMotion: s.reducedMotion, screenShake: s.screenShake }));
  const toast = new Toast();
  let game: Phaser.Game | undefined;
  let destroyed = false;

  // ===== HUD =====
  const sunVal = h('span', { class: 'hud__sun-value' }, String(PREVIEW_SUN));
  const waveBar = h('i', { style: '--v:0%' });
  const houseBar = h('i', { style: '--v:100%' });
  const threat = h('div', { class: 'threat', role: 'img', 'aria-label': 'Indikator ancaman per lajur: aman' }, ...Array.from({ length: 5 }, () => h('i', {})));
  const pauseBtn = button('Jeda', () => pause(), 'hud__pause', { 'aria-label': 'Jeda permainan' });
  const hud = h('header', { class: 'hud', 'aria-label': 'Status permainan' },
    h('div', { class: 'hud__sun', role: 'status', 'aria-label': `Sun ${PREVIEW_SUN}` }, h('span', { class: 'hud__sun-icon', 'aria-hidden': 'true' }), sunVal),
    h('div', { class: 'hud__block' }, h('span', { class: 'hud__label' }, h('span', {}, 'Gelombang'), h('span', {}, `0 / ${stage.waveCount}`)),
      h('div', { class: 'meter', role: 'progressbar', 'aria-label': 'Progres gelombang', 'aria-valuemin': '0', 'aria-valuemax': String(stage.waveCount), 'aria-valuenow': '0' }, waveBar)),
    h('div', { class: 'hud__block' }, h('span', { class: 'hud__label' }, h('span', {}, 'Rumah'), h('span', {}, '100%')),
      h('div', { class: 'meter meter--house', role: 'progressbar', 'aria-label': 'Status rumah', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '100' }, houseBar)),
    h('div', { class: 'hud__block', style: 'flex:0 0 auto' }, h('span', { class: 'hud__label' }, 'Ancaman'), threat),
    pauseBtn);

  // ===== Field =====
  const loading = h('div', { class: 'loading', role: 'status' }, h('div', { class: 'spinner' }), h('p', {}, 'Memuat kebun…'));
  const field = h('div', { class: 'play__field' }, h('span', { class: 'play__chip' }, `Pratinjau visual · ${stage.name}`), loading, toast.el);

  // ===== Tray =====
  const detail = h('div', { class: 'tray__detail', 'aria-live': 'polite' }, 'Pilih kartu tanaman.');
  const showDetail = (c: PlantCard | null) => {
    const d = (c ?? selected)?.def;
    if (!d) { detail.textContent = 'Pilih kartu tanaman.'; return; }
    detail.replaceChildren(h('b', {}, d.name), `${d.category} · ${d.role} · ${d.provisionalCost} Sun · cooldown ${d.provisionalCooldown} dtk. ${d.description}`);
  };
  let selected: PlantCard | null = null;
  const select = (c: PlantCard | null) => {
    if (selected) selected.setSelected(false);
    selected = c;
    if (c) c.setSelected(true);
    bridge.patch({ selectedPlant: c ? (c.def.id as PlantId) : null });
    showDetail(c);
  };
  const cards = PLANTS.map((p, i) => new PlantCard(p, i, (c) => {
    if (!c.available) { toast.show(c.state === 'cooldown' ? `${c.def.name} sedang cooldown` : `Sun tidak cukup untuk ${c.def.name}`); showDetail(c); return; }
    select(selected === c ? null : c);
  }));
  cards.forEach((c) => {
    c.setSun(PREVIEW_SUN);
    c.el.addEventListener('mouseenter', () => showDetail(c));
    c.el.addEventListener('focus', () => showDetail(c));
    c.el.addEventListener('mouseleave', () => showDetail(null));
  });
  const tray = h('div', { class: 'tray', role: 'toolbar', 'aria-label': 'Kartu tanaman', 'aria-orientation': 'horizontal' }, ...cards.map((c) => c.el));
  tray.addEventListener('keydown', (e) => {
    const i = cards.findIndex((c) => c.el === document.activeElement);
    if (i < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault();
    cards[(i + (e.key === 'ArrowRight' ? 1 : cards.length - 1)) % cards.length]!.el.focus();
  });

  // ===== Aksi =====
  function pause(): void {
    bridge.patch({ paused: true });
    const group = (label: string, ...btns: HTMLElement[]) => [h('div', { class: 'pmenu__label' }, label), h('div', { class: 'pmenu__group' }, ...btns)];
    const body = h('div', { class: 'pmenu' },
      ...group('Pratinjau UI',
        button('Panel menang', () => { d.close(); resultDialog('victory', () => ctx.play(stage), () => ctx.go('title')); }),
        button('Panel kalah', () => { d.close(); resultDialog('defeat', () => ctx.play(stage), () => ctx.go('title')); }),
        button('Cooldown kartu', () => { d.close(); const c = cards.find((x) => x.available) ?? cards[0]!; c.startCooldown(5); toast.show(`Cooldown ${c.def.name} 5 dtk (pratinjau)`); }),
        button('Getar layar', () => { d.close(); bridge.emit('shake', undefined); if (!store.get().screenShake || store.get().reducedMotion) toast.show('Getar layar nonaktif di pengaturan'); })));
    const d = openDialog({
      title: 'Jeda', body, onClose: () => bridge.patch({ paused: false }),
      actions: [
        { label: 'Keluar ke menu', kind: 'danger', onClick: () => confirmDialog({ title: 'Keluar ke menu?', message: 'Pratinjau ini akan ditutup.', confirmLabel: 'Keluar', danger: true, onConfirm: () => ctx.go('title') }) },
        { label: 'Bantuan', onClick: () => showTutorial() },
        { label: 'Pengaturan', onClick: () => window.setTimeout(() => ctx.shell.settings.open(), 0) },
        { label: 'Lanjut', kind: 'primary', autofocus: true }
      ]
    });
  }

  const onKey = (e: KeyboardEvent) => {
    if (document.getElementById('app')?.hasAttribute('inert')) return;
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT')) return;
    if (/^[0-9]$/.test(e.key)) { const i = (Number(e.key) + 9) % 10; cards[i]?.el.click(); }
    else if (e.key === 'Escape') { if (selected) select(null); else pause(); }
    else if (e.key === 'p' || e.key === 'P') pause();
  };
  document.addEventListener('keydown', onKey);

  bridge.on('notice', (m) => toast.show(m));

  async function start(): Promise<void> {
    try {
      const { createGame } = await import('../../game/createGame');
      if (destroyed) return;
      bridge.on('ready', () => loading.remove());
      game = createGame(field, bridge);
      field.append(toast.el);
    } catch (e) {
      console.error('[LvE] gagal memulai pratinjau', e);
      loading.replaceChildren(h('p', { role: 'alert' }, 'Gagal memuat pratinjau.'), button('Coba lagi', () => ctx.play(stage), 'btn--primary'), button('Menu', () => ctx.go('title')));
    }
  }

  const el = h('section', { class: 'play', 'aria-label': `Pratinjau ${stage.name}` }, hud, field, h('div', { class: 'tray-wrap' }, detail, tray));
  return {
    el,
    focus: () => {
      void start();
      if (!tutorialSeen) { tutorialSeen = true; showTutorial(); }
    },
    destroy: () => {
      destroyed = true;
      document.removeEventListener('keydown', onKey);
      offStore(); bridge.clear(); toast.destroy(); cards.forEach((c) => c.destroy());
      game?.destroy(true);
    }
  };
}
