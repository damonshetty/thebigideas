#!/usr/bin/env bash
# One possible option, not deployed. The chosen plan is in PR #5.
# Offline only: compile, lint, and PSRule. No Azure login, no what-if, no deploy.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BICEP="${BICEP:-bicep}"
TEMPLATE="/tmp/thebigideas-azure-option.json"
PARAMETERS="/tmp/thebigideas-azure-option.parameters.json"

if ! command -v "$BICEP" >/dev/null 2>&1; then
  echo "bicep CLI not found. Install the pinned release used by .github/workflows/azure-option.yml." >&2
  exit 1
fi

echo "bicep: $("$BICEP" --version)"

"$BICEP" build "$ROOT/main.bicep" --outfile "$TEMPLATE"

lint_failed=0
while IFS= read -r file; do
  echo "lint $file"
  if ! output="$("$BICEP" lint "$file" 2>&1)"; then
    printf '%s\n' "$output"
    lint_failed=1
    continue
  fi
  if [ -n "$output" ]; then
    printf '%s\n' "$output"
  fi
  if printf '%s\n' "$output" | grep -E ':(Warning|Error) ' >/dev/null; then
    lint_failed=1
  fi
done < <(find "$ROOT" -type f \( -name '*.bicep' -o -name '*.bicepparam' \) | sort)

if [ "$lint_failed" -ne 0 ]; then
  echo "bicep lint failed." >&2
  exit 1
fi

# Analysis parameters only. Key Vault references are not resolved. No secret values.
cat > "$PARAMETERS" << 'EOF'
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentParameters.json#",
  "contentVersion": "1.0.0.0",
  "metadata": {
    "description": "One possible option, not deployed. The chosen plan is in PR #5."
  },
  "parameters": {
    "location": { "value": "uksouth" },
    "namePrefix": { "value": "tbi" },
    "environmentName": { "value": "exam" },
    "deployFreshnessMonitor": { "value": true },
    "postgresAdminLogin": { "value": "tbiadmin" },
    "postgresAadAdminObjectId": { "value": "00000000-0000-0000-0000-000000000000" },
    "postgresAadAdminName": { "value": "replace-before-any-deploy" },
    "postgresAdminPassword": {
      "reference": {
        "keyVault": {
          "id": "/subscriptions/ffffffff-ffff-ffff-ffff-ffffffffffff/resourceGroups/ps-rule-test-rg/providers/Microsoft.KeyVault/vaults/example"
        },
        "secretName": "postgres-admin-password"
      }
    },
    "payloadSecret": {
      "reference": {
        "keyVault": {
          "id": "/subscriptions/ffffffff-ffff-ffff-ffff-ffffffffffff/resourceGroups/ps-rule-test-rg/providers/Microsoft.KeyVault/vaults/example"
        },
        "secretName": "payload-secret"
      }
    },
    "mcpToken": {
      "reference": {
        "keyVault": {
          "id": "/subscriptions/ffffffff-ffff-ffff-ffff-ffffffffffff/resourceGroups/ps-rule-test-rg/providers/Microsoft.KeyVault/vaults/example"
        },
        "secretName": "mcp-token"
      }
    }
  }
}
EOF

pwsh -NoLogo -Command "
\$ErrorActionPreference = 'Stop'
Import-Module PSRule.Rules.Azure -RequiredVersion 1.47.0
if ((Get-Module PSRule.Rules.Azure).Version.ToString() -ne '1.47.0') {
  throw 'PSRule.Rules.Azure must be 1.47.0.'
}
\$subscription = @{
  subscriptionId = 'ffffffff-ffff-ffff-ffff-ffffffffffff'
  tenantId = 'ffffffff-ffff-ffff-ffff-ffffffffffff'
  displayName = 'PSRule Test Subscription'
  state = 'NotDefined'
}
\$resourceGroup = @{
  name = 'ps-rule-test-rg'
  location = 'uksouth'
}
\$option = '$ROOT/ps-rule.yaml'
\$resources = @(Export-AzRuleTemplateData -TemplateFile '$TEMPLATE' -ParameterFile '$PARAMETERS' -PassThru -ResourceGroup \$resourceGroup -Subscription \$subscription)
\$resourceResults = @(\$resources | Invoke-PSRule -Module PSRule.Rules.Azure -Option \$option -Outcome All)
\$fileResults = @(Invoke-PSRule -InputPath '$TEMPLATE' -Module PSRule.Rules.Azure -Format File -Option \$option -Outcome All)
\$all = @(\$resourceResults + \$fileResults)
\$all | Group-Object Outcome | Sort-Object Name | ForEach-Object { '{0} {1}' -f \$_.Count, \$_.Name }
\$failed = @(\$all | Where-Object { \$_.Outcome -eq 'Fail' -or \$_.Outcome -eq 'Error' })
if (\$failed.Count -gt 0) {
  \$failed | Sort-Object RuleName, TargetName | ForEach-Object { '{0} | {1}' -f \$_.RuleName, \$_.TargetName }
  throw ('PSRule failed: ' + \$failed.Count)
}
Write-Host 'PSRule passed.'
"

echo "Offline checks passed. Nothing was deployed."
