#!/bin/sh
# Runs once, on the first start with an empty database volume (and after reset-demo.ps1).
set -e
echo "Restoring the demo database ..."
pg_restore --no-owner --no-privileges --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB" /demo-data/thebigideas-demo.dump
echo "Demo database restored."
