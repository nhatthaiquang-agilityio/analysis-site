#!/bin/sh
set -eu

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22 or newer is required to build with Vercel CLI." >&2
  exit 1
fi

NODE_MAJOR=$(node -p 'Number(process.versions.node.split(".")[0])')
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "Vercel CLI 69.10.0 requires Node.js 22 or newer; found $(node --version)." >&2
  exit 1
fi

SCRIPT_DIR=$(CDPATH= cd "$(dirname "$0")" && pwd)
PROJECT_ROOT=$(CDPATH= cd "$SCRIPT_DIR/.." && pwd)
VERCEL_BIN="$PROJECT_ROOT/node_modules/.bin/vercel"

if [ ! -x "$VERCEL_BIN" ]; then
  echo "Vercel CLI is not installed. Run npm install first." >&2
  exit 1
fi

cd "$PROJECT_ROOT"
"$VERCEL_BIN" build --prod
