#!/usr/bin/env bash
# Optional one-time setup for keyless GitHub releases. No keys or billing changes.
set -euo pipefail
cd "$(dirname "$0")/.."
project=yunxiu-wenxian
number=423070452555
pool=yunxiu-hosting
provider=github-main
account=yunxiu-web-release
email="$account@$project.iam.gserviceaccount.com"
role=yunxiuHostingPublish
permissions=firebasehosting.sites.get,firebasehosting.sites.list,firebasehosting.sites.update,firebase.projects.get,resourcemanager.projects.get,serviceusage.services.get,serviceusage.services.use
repo=subved/xiuxian-web-game
workflow="$repo/.github/workflows/firebase-hosting.yml@refs/heads/main"
condition="assertion.repository_owner_id=='11721614' && assertion.repository_id=='1495653984' && assertion.repository=='$repo' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='$workflow' && (assertion.event_name=='push' || assertion.event_name=='workflow_dispatch')"
issuer=https://token.actions.githubusercontent.com
principal="principalSet://iam.googleapis.com/projects/$number/locations/global/workloadIdentityPools/$pool/attribute.repository_id/1495653984"
[[ -f .github/workflows/firebase-hosting.yml ]] || { echo '请先启用仓库中的 Firebase 发布工作流。' >&2; exit 1; }
[[ "$(gcloud projects describe "$project" --format='value(projectNumber)')" == "$number" ]] || exit 1
gcloud services enable iam.googleapis.com cloudresourcemanager.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  --project="$project" --quiet
scope=(--project="$project" --location=global)
pools=(gcloud iam workload-identity-pools)
if ! "${pools[@]}" describe "$pool" "${scope[@]}" >/dev/null 2>&1; then
  "${pools[@]}" create "$pool" "${scope[@]}" --display-name='Yunxiu Hosting only'
fi
providers=("${pools[@]}" providers)
if ! "${providers[@]}" describe "$provider" "${scope[@]}" --workload-identity-pool="$pool" >/dev/null 2>&1; then
  "${providers[@]}" create-oidc "$provider" "${scope[@]}" --workload-identity-pool="$pool" \
    --issuer-uri="$issuer" --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id' \
    --attribute-condition="$condition"
fi
# Refuse to reuse a shared pool, a different provider, or an expanded role.
"${providers[@]}" list "${scope[@]}" --workload-identity-pool="$pool" --format=json |
  node -e '
    const [rule,issuer]=process.argv.slice(1),all=JSON.parse(require("node:fs").readFileSync(0,"utf8")),p=all[0];
    if(all.length!==1||!p.name.endsWith("/providers/github-main")||p.attributeCondition!==rule||
       p.oidc?.issuerUri!==issuer||p.attributeMapping?.["attribute.repository_id"]!=="assertion.repository_id"||
       p.disabled||p.oidc.allowedAudiences?.length)throw Error("Unexpected identity pool configuration")
  ' "$condition" "$issuer"
if ! gcloud iam roles describe "$role" --project="$project" >/dev/null 2>&1; then
  gcloud iam roles create "$role" --project="$project" --title='Yunxiu Hosting Publisher' --stage=GA --permissions="$permissions"
fi
gcloud iam roles describe "$role" --project="$project" --format=json | node -e '
  const role=JSON.parse(require("node:fs").readFileSync(0,"utf8"));
  if(role.deleted||role.includedPermissions.sort().join()!==process.argv[1].split(",").sort().join())throw Error("Unexpected role permissions")
' "$permissions"
if ! gcloud iam service-accounts describe "$email" --project="$project" >/dev/null 2>&1; then
  gcloud iam service-accounts create "$account" --project="$project" --display-name='Yunxiu Firebase Hosting release'
fi
# A release identity must not inherit unrelated project roles.
gcloud projects get-iam-policy "$project" --format=json | node -e '
  const p=JSON.parse(require("node:fs").readFileSync(0,"utf8"));
  if(p.bindings.some(b=>b.members.includes(process.argv[1])&&b.role!==process.argv[2]))
    throw Error("Use a dedicated publishing identity")
' "serviceAccount:$email" "projects/$project/roles/$role"
gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:$email" \
  --role="projects/$project/roles/$role" --condition=None --quiet --format=none
gcloud iam service-accounts add-iam-policy-binding "$email" --project="$project" \
  --member="$principal" --role=roles/iam.workloadIdentityUser --condition=None --quiet --format=none
echo '已授权此游戏仓库的 main 分支发布网页。未创建私钥，未授予存档读写权限。'
