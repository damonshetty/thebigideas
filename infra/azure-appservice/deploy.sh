#!/usr/bin/env bash
# Create or update rg-thebigideas-uk-south with a Linux B1 App Service plan
# and a web app that pulls from GHCR. Damon runs this after az login.
# This script does not sign in, does not change DNS, and is refused in CI.

set -euo pipefail

if [[ -n "${GITHUB_ACTIONS:-}" ]]; then
  echo "deploy.sh: refusing to run in GitHub Actions. This script is for Damon's machine after az login." >&2
  exit 1
fi

if ! command -v az >/dev/null 2>&1; then
  echo "deploy.sh: the Azure CLI (az) is not installed." >&2
  exit 1
fi

if ! az account show >/dev/null 2>&1; then
  echo "deploy.sh: you are not signed in. Run az login, check the trial credit and the tbi-monthly budget, then run this script again." >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")" && pwd)"
RESOURCE_GROUP="${TBI_RESOURCE_GROUP:-rg-thebigideas-uk-south}"
LOCATION="${TBI_LOCATION:-uksouth}"
need() {
  local name="$1"
  if [[ -z "${!name:-}" ]]; then
    echo "deploy.sh: set $name in the shell. Do not put it in git." >&2
    exit 1
  fi
}

need TBI_WEB_IMAGE
IMAGE="$TBI_WEB_IMAGE"
need DATABASE_URL
need PAYLOAD_SECRET
need TBI_GHCR_READ_TOKEN
if [[ -z "${DATABASE_SSL_CA:-}" && -n "${DATABASE_SSL_CA_FILE:-}" ]]; then
  DATABASE_SSL_CA="$(cat "$DATABASE_SSL_CA_FILE")"
  export DATABASE_SSL_CA
fi
need DATABASE_SSL_CA

if [[ -z "${S3_ENDPOINT:-}" || -z "${S3_ACCESS_KEY_ID:-}" || -z "${S3_SECRET_ACCESS_KEY:-}" ]]; then
  echo "deploy.sh: set S3_ENDPOINT, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY for Supabase Storage." >&2
  exit 1
fi

# Never print secret values.
echo "deploy.sh: resource group $RESOURCE_GROUP in $LOCATION"
echo "deploy.sh: image $IMAGE"
echo "deploy.sh: creating the group if it is missing (this starts the B1 bill once the plan exists)."

az group create --name "$RESOURCE_GROUP" --location "$LOCATION" --tags application=thebigideas option=azure-appservice-b1 >/dev/null

az deployment group create \
  --resource-group "$RESOURCE_GROUP" \
  --template-file "$ROOT/main.bicep" \
  --parameters "$ROOT/main.example.bicepparam" \
  --parameters image="$IMAGE" \
  --name "tbi-appservice"

APP_NAME="$(az deployment group show --resource-group "$RESOURCE_GROUP" --name tbi-appservice --query properties.outputs.webAppName.value -o tsv)"
# Also turn these off here, in case a later Bicep change drops the policy resources.
# Do not print app settings or other secrets.
for policy in scm ftp; do
  az resource update \
    --resource-group "$RESOURCE_GROUP" \
    --namespace Microsoft.Web \
    --resource-type basicPublishingCredentialsPolicies \
    --name "$policy" \
    --parent "sites/${APP_NAME}" \
    --set properties.allow=false >/dev/null
done
echo "deploy.sh: SCM and FTP basic publishing credentials are off."

echo "deploy.sh: done. The default hostname is in the deployment outputs. Do not change DNS until the preview looks right."
echo "deploy.sh: load the content and reindex from this machine next (see docs/deploy-azure-appservice.md)."
