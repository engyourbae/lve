/** Emitter bertipe kecil, tanpa dependensi. */
export class TypedEmitter<E extends { [K in keyof E]: unknown }> {
  private map = new Map<keyof E, Set<(p: never) => void>>();
  on<K extends keyof E>(k: K, fn: (p: E[K]) => void): () => void {
    let s = this.map.get(k);
    if (!s) { s = new Set(); this.map.set(k, s); }
    s.add(fn as (p: never) => void);
    return () => { s!.delete(fn as (p: never) => void); };
  }
  emit<K extends keyof E>(k: K, p: E[K]): void {
    this.map.get(k)?.forEach((fn) => (fn as (p: E[K]) => void)(p));
  }
  clear(): void { this.map.clear(); }
}
