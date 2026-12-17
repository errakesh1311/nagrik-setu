#!/usr/bin/env bash
# Rebuilds the static site into public/
set -euo pipefail
cd "$(dirname "$0")"
rm -rf public
python3 generator/gen3.py public
# the admin panel shows rent agreements in the same format customers see
if [ -d ../backend/public/admin ]; then
  cp assets/rent.js ../backend/public/admin/rent-doc.js
  cp assets/site.css ../backend/public/admin/doc.css
fi
echo "Done. Upload the contents of frontend/public/ to your web host."
