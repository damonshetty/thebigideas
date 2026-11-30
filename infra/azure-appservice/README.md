# App Service B1 (UK South)

Chosen hosting option, 30 November 2026. Not deployed by CI.

The plain-English steps for Damon are in [docs/deploy-azure-appservice.md](../../docs/deploy-azure-appservice.md).

- `main.bicep` and `main.example.bicepparam` describe a Linux B1 plan and a web app that pulls from GHCR. Secrets come from the shell, not from git.
- `deploy.sh` creates `rg-thebigideas-uk-south` and applies that template. It refuses to run in GitHub Actions and it does not sign in.
- `check-b1-memory.sh` builds the production image locally and measures memory against the 1.75 GiB B1 cap. It does not use Azure. On 30 November 2026 the image was 1655.1 MiB uncompressed and peaked at 228.8 MiB after loading the local model.
