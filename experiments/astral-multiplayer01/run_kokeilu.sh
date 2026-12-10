#!/usr/bin/env bash
# Astral-moninpelikokeilu: palvelin + demo + testit (ASTRAL-MULTIPLAYER01).
#
# Kaynnistaa Python-palvelimen (draft PR #61, haara
# feature/astral-python-server01) valiaikaisella data-hakemistolla,
# ajaa kahden pelaajan demon ja unittestit sita vasten ja sammuttaa
# palvelimen. Palvelin EI ole mukana tassa haarassa (PR #61 on yha
# draft, ei mergatty), joten skripti etsii sen:
#   1. $ASTRAL_SERVER_DIR (polku hakemistoon, jossa astral_server.py)
#   2. <repo>/server/astral-python-server01 (jos PR #61 on mergatty)
# Jos kumpikaan ei loydy, skripti pysahtyy selkeaan virheeseen.
#
# Kaytto repon juuresta tai mistin tahansa:
#   bash experiments/astral-multiplayer01/run_kokeilu.sh
#   ASTRAL_SERVER_DIR=/polku/server/astral-python-server01 bash .../run_kokeilu.sh
#   ASTRAL_SERVER_PORT=18765 bash .../run_kokeilu.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${ASTRAL_SERVER_PORT:-18765}"
BASE_URL="http://127.0.0.1:${PORT}"

# Etsi palvelimen hakemisto.
if [ -n "${ASTRAL_SERVER_DIR:-}" ]; then
  SERVER_DIR="$ASTRAL_SERVER_DIR"
elif [ -f "$SCRIPT_DIR/../../../server/astral-python-server01/astral_server.py" ]; then
  SERVER_DIR="$SCRIPT_DIR/../../../server/astral-python-server01"
else
  echo "VIRHE: Python-palvelinta (astral_server.py) ei loydy." >&2
  echo "Aseta ASTRAL_SERVER_DIR, esim.:" >&2
  echo "  ASTRAL_SERVER_DIR=/polku/astral-fusion2/server/astral-python-server01 $0" >&2
  echo "Palvelin on haaralla feature/astral-python-server01 (draft PR #61)," >&2
  echo "sita ei ole mergatty mainiin." >&2
  exit 1
fi
[ -f "$SERVER_DIR/astral_server.py" ] || {
  echo "VIRHE: $SERVER_DIR/astral_server.py puuttuu." >&2; exit 1; }

DATA_DIR="$(mktemp -d /tmp/astral-mp-data.XXXXXX)"
cleanup() {
  if [ -n "${SERVER_PID:-}" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -rf "$DATA_DIR"
}
trap cleanup EXIT

echo "== Kaynnistetaan palvelin $SERVER_DIR (portti $PORT, data $DATA_DIR)"
python3 "$SERVER_DIR/astral_server.py" --host 127.0.0.1 --port "$PORT" \
  --data-dir "$DATA_DIR" --quiet >"$DATA_DIR/server.log" 2>&1 &
SERVER_PID=$!

for _ in $(seq 1 50); do
  if curl -fsS "$BASE_URL/health" >/dev/null 2>&1; then break; fi
  sleep 0.1
done
curl -fsS "$BASE_URL/health" || {
  echo "VIRHE: palvelin ei vastannut /health:iin. Loki:" >&2
  cat "$DATA_DIR/server.log" >&2; exit 1; }

export ASTRAL_SERVER_URL="$BASE_URL"
echo "== Demo: kaksi pelaajaa (Niitty)"
python3 "$SCRIPT_DIR/demo_kaksi_pelaajaa.py"
echo "== Testit"
python3 -m unittest discover -s "$SCRIPT_DIR" -p "test_*.py" -v
echo "== KOKEILU PASS (palvelin sammutettu, data poistettu)"
