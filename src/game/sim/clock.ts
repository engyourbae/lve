import { SIM } from '../data/combat';

/**
 * Akumulator langkah tetap dengan batas. Delta frame dijepit (maxFrameDelta) dan jumlah langkah dibatasi
 * (maxSteps) → setelah tab disembunyikan / jeda panjang simulasi tidak "mengejar" ribuan langkah.
 */
export class FixedStepClock {
  private acc = 0;
  constructor(readonly step: number = SIM.step, readonly maxDelta: number = SIM.maxFrameDelta, readonly maxSteps: number = SIM.maxStepsPerFrame) {}

  /** Konsumsi delta nyata (detik); kembalikan jumlah langkah yang harus dijalankan. */
  consume(deltaSeconds: number): number {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return 0;
    this.acc += Math.min(deltaSeconds, this.maxDelta);
    let n = Math.floor(this.acc / this.step + 1e-9);
    if (n > this.maxSteps) { n = this.maxSteps; this.acc = 0; } else this.acc -= n * this.step;
    return n;
  }
  reset(): void { this.acc = 0; }
  get pending(): number { return this.acc; }
}
