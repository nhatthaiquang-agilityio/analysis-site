#!/bin/sh
set -eu

if ! command -v npx >/dev/null 2>&1; then
  echo "npx is required. Install Node.js and npm, then try again." >&2
  exit 1
fi

npx --yes vercel@69.10.0 login
npx --yes vercel@69.10.0 whoami
