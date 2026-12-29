#!/bin/bash
# Check the layout after changing it.
set -euo pipefail
cd "$(dirname "$0")/.."
npx esbuild desa/check.ts --bundle --format=esm --log-level=warning | node --input-type=module -
