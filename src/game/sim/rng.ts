/** RNG deterministik (mulberry32). Seed yang sama → urutan yang sama; dipakai simulasi dan tes replay. */
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0; }

  /** Float di [0, 1). */
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Bilangan bulat di [0, n). */
  int(n: number): number { return Math.min(n - 1, Math.floor(this.next() * n)); }

  /** Float di [min, max). */
  range(min: number, max: number): number { return min + this.next() * (max - min); }

  get state(): number { return this.s; }
}
