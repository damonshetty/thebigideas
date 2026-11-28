# Azure hosting option

One possible option, not deployed. The chosen plan is in PR #5.

This folder is a Bicep sketch. It has not been deployed. It does not sign in to Azure and it does not spend money. The plain-English note for Damon is [docs/azure-hosting-option.md](../../docs/azure-hosting-option.md).

`main.bicep` is the entry point. Modules are in `modules/`. `main.example.bicepparam` and `main.freshness.example.bicepparam` are examples. They contain no secret values. The freshness monitor is off in the first example and on in the second.

`check.sh` compiles the template, lints it, and runs PSRule for Azure 1.47.0 offline. The GitHub workflow `.github/workflows/azure-option.yml` calls that script. It does not run `az login`, what-if, or a deployment.
