#!/usr/bin/env bash
# Collects exactly what the public site serves into _site/.
# Run after building the staff system (cd system && npm run build).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f system/dist/index.html ]; then
  echo "system/dist is missing. Build it first: cd system && npm ci && npm run build" >&2
  exit 1
fi

rm -rf _site
mkdir _site
cp index.html _site/
cp -R general invoice-maker projects _site/
cp -R system/dist _site/app
touch _site/.nojekyll
echo "Site assembled in _site/ ($(find _site -type f | wc -l | tr -d ' ') files)."
