#!/usr/bin/env bash
# Run from an authenticated Google Cloud Shell checkout, once for this project.
set -euo pipefail
cd "$(dirname "$0")/.."
project=yunxiu-wenxian
if [[ "$(gcloud projects describe "$project" --format='value(projectNumber)')" != '423070452555' ]]; then
  echo '项目编号不匹配。请使用有权管理云岫问仙的账号。' >&2
  exit 1
fi
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0])>=22 ? 0 : 1)' ||
   node -e 'let [a,b]=process.versions.node.split(".").map(Number);process.exit(a===22&&b<12?0:1)'; then
  if [[ -s "$HOME/.nvm/nvm.sh" ]]; then
    set +u
    # shellcheck disable=SC1091
    source "$HOME/.nvm/nvm.sh"
    nvm install 24
    nvm use 24
    set -u
  else
    echo '请使用 Node.js 22.12 或更高版本。' >&2
    exit 1
  fi
fi
cli=(npx --yes --package=firebase-tools@15.40.0 firebase)
sites=$("${cli[@]}" hosting:sites:list --project "$project" --json --non-interactive) || {
  echo '无法读取 Firebase Hosting，请先确认当前账号有发布权限。' >&2
  exit 1
}
if [[ "$(node -e '
  const sites=JSON.parse(require("node:fs").readFileSync(0,"utf8")).result.sites;
  if(!Array.isArray(sites))throw Error("Missing Hosting site list");
  console.log(sites.some(site=>site.name.endsWith("/sites/yunxiu-wenxian"))?"ready":"missing")
' <<<"$sites")" == missing ]]; then
  "${cli[@]}" hosting:sites:create "$project" --project "$project" --non-interactive
fi
bash scripts/firebase-release.sh
echo '正式站已发布，旧站和数据库保持不变。'
if [[ "${1:-}" == --auto ]]; then
  bash scripts/authorize-hosting.sh
fi
