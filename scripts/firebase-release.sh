#!/usr/bin/env bash
# Publish only the game. Firestore rules, player data and other services are independent.
set -euo pipefail
cd "$(dirname "$0")/.."
project=yunxiu-wenxian
case "${1:-build}" in
  build)
    npm ci --no-audit --no-fund
    npm run build
    npm test
    ;;
  --built) ;;
  *) echo '用法：npm run deploy' >&2; exit 2 ;;
esac
node scripts/check-hosting.mjs local
if [[ -n "${YUNXIU_CLI:-}" ]]; then
  cli=("$YUNXIU_CLI")
else
  cli=(npx --yes --package=firebase-tools@15.40.0 firebase)
fi
"${cli[@]}" deploy --non-interactive --project "$project" --only hosting
node scripts/check-hosting.mjs live
