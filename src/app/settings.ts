/** State pengaturan. Disimpan di localStorage lewat `loadSettings`/`persistSettings` (aman bila penyimpanan tidak tersedia). */
import { readJson, writeJson, SETTINGS_KEY, type KV } from './storage';
export type Language = 'id' | 'en';

export interface SettingsState {
  masterVolume: number; // 0..100
  musicVolume: number;
  sfxVolume: number;
  reducedMotion: boolean;
  screenShake: boolean;
  /** Bisukan semua efek suara (tombol bisu). */
  muted: boolean;
  language: Language;
}

export const DEFAULT_SETTINGS: Readonly<SettingsState> = {
  masterVolume: 80,
  musicVolume: 70,
  sfxVolume: 80,
  reducedMotion: false,
  screenShake: true,
  muted: false,
  language: 'id'
};

export function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(100, Math.max(0, Math.round(v)));
}

type Listener = (s: Readonly<SettingsState>) => void;

export class SettingsStore {
  private state: SettingsState;
  private listeners = new Set<Listener>();

  constructor(initial: Partial<SettingsState> = {}) {
    this.state = { ...DEFAULT_SETTINGS, ...initial };
  }

  get(): Readonly<SettingsState> { return this.state; }

  set<K extends keyof SettingsState>(key: K, value: SettingsState[K]): void {
    const next = typeof value === 'number' ? (clampVolume(value) as SettingsState[K]) : value;
    if (this.state[key] === next) return;
    this.state = { ...this.state, [key]: next };
    this.listeners.forEach((l) => l(this.state));
  }

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}

const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? clampVolume(v) : d);
const bool = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);

/** Baca pengaturan tersimpan; nilai rusak/asing diganti bawaan per kolom. `fallback` = bawaan dinamis (mis. reduced motion dari OS). */
export function loadSettings(kv: KV | null, fallback: Partial<SettingsState> = {}): SettingsState {
  const base = { ...DEFAULT_SETTINGS, ...fallback };
  const raw = readJson(kv, SETTINGS_KEY);
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Record<string, unknown>;
  return {
    masterVolume: num(o.masterVolume, base.masterVolume), musicVolume: num(o.musicVolume, base.musicVolume), sfxVolume: num(o.sfxVolume, base.sfxVolume),
    reducedMotion: bool(o.reducedMotion, base.reducedMotion), screenShake: bool(o.screenShake, base.screenShake), muted: bool(o.muted, base.muted),
    language: o.language === 'en' || o.language === 'id' ? o.language : base.language
  };
}

/** Simpan otomatis setiap perubahan. Mengembalikan fungsi berhenti. */
export function persistSettings(store: SettingsStore, kv: KV | null): () => void {
  return store.subscribe((s) => { writeJson(kv, SETTINGS_KEY, s); });
}
