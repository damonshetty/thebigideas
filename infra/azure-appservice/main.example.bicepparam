// Example only. Secret values are read from the shell at deploy time and are
// not stored in this file. See docs/deploy-azure-appservice.md.

using './main.bicep'

param location = 'uksouth'
param namePrefix = 'tbi'
param environmentName = 'web'
param image = 'ghcr.io/damonshetty/thebigideas-web:replace-with-tag'
param registryUsername = 'damonshetty'
param registryPassword = readEnvironmentVariable('TBI_GHCR_READ_TOKEN', '')
param databaseUrl = readEnvironmentVariable('DATABASE_URL', '')
param databaseSslCa = readEnvironmentVariable('DATABASE_SSL_CA', '')
param payloadSecret = readEnvironmentVariable('PAYLOAD_SECRET', '')
param s3AccessKeyId = readEnvironmentVariable('S3_ACCESS_KEY_ID', '')
param s3SecretAccessKey = readEnvironmentVariable('S3_SECRET_ACCESS_KEY', '')
param siteUrl = 'https://thebigideas.org'
param s3Bucket = 'media'
param s3Endpoint = readEnvironmentVariable('S3_ENDPOINT', '')
param s3Region = 'eu-west-2'
param alwaysOn = true
