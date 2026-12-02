#!/usr/bin/env bash
# Bouwt de site voor één klant: kern (public/) + klantmap. Gebruik: tools/build-client.sh <klantmap> <uitvoermap>
# De klantmap bevat brand.json, assets/ en fonts/ (zie client-template/).
set -euo pipefail
KLANT="$(cd "$1" && pwd)"; OUT="$2"
CORE="$(cd "$(dirname "$0")/.." && pwd)"
node "$CORE/tools/check-brand.js" "$KLANT" "$CORE/public"
ID=$(node -e "console.log(JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')).id)" "$KLANT/brand.json")
rm -rf "$OUT"; mkdir -p "$OUT"
cp -r "$CORE/public/." "$OUT/"
rm -rf "$OUT/clients"; mkdir -p "$OUT/clients/$ID"
tar -C "$KLANT" --exclude=.git --exclude=.github --exclude=README.md -cf - . | tar -C "$OUT/clients/$ID" -xf -
printf '{ "default": "%s" }\n' "$ID" > "$OUT/clients/index.json"
echo "Klant '$ID' gebouwd in $OUT"
