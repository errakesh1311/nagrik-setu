#!/usr/bin/env bash
# Rebuilds the static site into public/
set -euo pipefail
cd "$(dirname "$0")"
rm -rf public
python3 generator/gen3.py public
echo "Done. Upload the contents of frontend/public/ to your web host."
