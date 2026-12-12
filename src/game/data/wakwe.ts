import { LEVELS } from './levels';

/** Komentar Wak We di peta level, sesuai progres. Murni (tanpa DOM) supaya mudah diuji. */
export function wakweMapComment(levels: Readonly<Record<string, { stars: number }>>): string {
  const done = LEVELS.filter((l) => levels[l.id]);
  const next = LEVELS.find((l) => !levels[l.id]);
  const stars = done.reduce((n, l) => n + (levels[l.id]?.stars ?? 0), 0);
  if (done.length === 0) return 'Selamat datang di kebunku, Nak. Mulai dari level 1-1, pelan-pelan saja.';
  if (!next) {
    return stars === LEVELS.length * 3
      ? 'Bintang tiga di semua level! Kebunku belum pernah seaman ini. Coba mode Survival, Nak.'
      : 'Semua level sudah kamu lewati! Kejar bintang yang kurang, atau coba mode Survival.';
  }
  const last = done[done.length - 1];
  if (next.chapter === 2 && next.number === 1) return 'Bab 1 beres, tapi mereka balik lagi dengan pasukan lebih rapat. Bab 2 sudah terbuka.';
  if (next.chapter === 2) {
    const ch2Stars = LEVELS.filter((l) => l.chapter === 2).reduce((n, l) => n + (levels[l.id]?.stars ?? 0), 0);
    return ch2Stars < (next.number - 1) * 2
      ? `Bab 2 memang berat. Lanjut ke level ${next.id}, dan ulangi level lama kalau perlu bintang.`
      : `Hebat! Lanjut ke level ${next.id}: ${next.name}.`;
  }
  if (last && (levels[last.id]?.stars ?? 3) < 3 && last.chapter === 1) return `Level ${last.id} baru ${levels[last.id]!.stars} bintang. Ulangi kalau mau tiga, atau lanjut ke ${next.id}.`;
  return `Bagus, Nak! Berikutnya level ${next.id}: ${next.name}.`;
}
