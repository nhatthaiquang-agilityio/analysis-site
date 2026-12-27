#!/bin/sh
set -eu

if ! command -v npx >/dev/null 2>&1; then
  echo "npx is required. Install Node.js and npm, then try again." >&2
  exit 1
fi

SCRIPT_DIR=$(CDPATH= cd "$(dirname "$0")" && pwd)
PROJECT_ROOT=$(CDPATH= cd "$SCRIPT_DIR/.." && pwd)
cd "$PROJECT_ROOT"

npx --yes vercel@69.10.0 --prod
