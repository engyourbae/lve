/** State pengaturan di memori. Persistensi baru diimplementasikan di Stage 08. */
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
