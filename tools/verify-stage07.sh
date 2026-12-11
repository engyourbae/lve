#!/usr/bin/env bash
# Verifikasi nyata Stage 06+07 (Bagian 0): jalankan di komputer dengan jaringan. Berhenti di galat pertama.
set -euo pipefail
cd "$(dirname "$0")/.."
echo "== npm ci";            npm ci
echo "== typecheck";         npm run typecheck
echo "== tes unit (Vitest)"; npm test
echo "== build";             npm run build
echo "== e2e semua proyek";  npx playwright install --with-deps chromium >/dev/null 2>&1 || true
npx playwright test
echo "== FPS (laporkan; set LVE_MIN_FPS=50 di HP/perangkat nyata)"
npx playwright test --project=phone-844x350 perf
echo "== screenshot game asli -> docs/qa-screenshots"
npx playwright test --project=phone-844x350 screenshots
echo "SELESAI. Salin hasil ke docs/PROGRESS-LOG.md (lulus / gagal / angka FPS / perangkat)."
