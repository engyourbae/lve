# Performa — cara ukur

## Di komputer (renderer perangkat lunak, bukan angka HP)
`npm run build`, lalu `LVE_CHROME_EXE=<chrome> node tools/profile-r5.mjs perf|fx|boot|leak|layers|floor [--out hasil.json]`.
Audit pendengar: `node tools/listener-audit-r5.mjs` (selisih harus kosong).

## Di HP (Chrome Android)
1. Pasang PWA atau buka `https://engyourbae.github.io/lve/?qa=perf`; mulai level Hujan.
2. Hubungkan ke Chrome desktop (`chrome://inspect`), buka konsol dan jalankan:
   `let n=0,t0=performance.now();(function f(t){n++;t-t0<5000?requestAnimationFrame(f):console.log(n*1000/(t-t0))})(t0)`
3. Ulangi dengan `?qa=fx`.
4. Ambang wajar: `perf` ≥ 50 fps pada HP menengah, `fx` tidak di bawah 30 fps; partikel ≤ 120 (`__lveQa.particles()`).
5. Memori: DevTools → Memory, ambil snapshot setelah 1 dan 6 kali mulai/keluar level; heap harus mendatar, tanpa kanvas tersisa.
6. Catat perangkat, browser, angka, dan masalah di bagian "HASIL DARI HP" pada prompt.
