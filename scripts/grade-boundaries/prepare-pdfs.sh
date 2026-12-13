#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$root"
if ! python3 -c 'import reportlab; assert reportlab.Version == "4.4.9"' 2>/dev/null; then
  cache="${TMPDIR:-/tmp}/elevateu-reportlab-4.4.9-$(id -u)"
  python3 -m venv "$cache"
  "$cache/bin/python" -m pip install --disable-pip-version-check --no-input -r scripts/grade-boundaries/requirements-render.txt
  py="$cache/bin/python"
else
  py=python3
fi
"$py" scripts/grade-boundaries/render-series.py "$root" src/lib/gradeBoundaries/*.json
