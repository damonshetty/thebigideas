// Slim App Service B1 Linux plan for The Big Ideas in UK South.
// Chosen plan, 30 Nov 2026. Not deployed by CI. Damon runs deploy.sh after
// confirming the monthly cost (about £9.86) and after az login.
// This file does not create a database, a registry, Application Insights,
// or a custom domain. Those steps are in docs/deploy-azure-appservice.md.

@description('Azure region. Keep this as UK South.')
param location string = 'uksouth'

@description('Short lowercase prefix used in resource names. Letters and digits only.')
@minLength(2)
@maxLength(6)
param namePrefix string = 'tbi'

@description('Short environment name used in resource names.')
@minLength(2)
@maxLength(8)
param environmentName string = 'web'

@description('Full GHCR image, including the tag. Example: ghcr.io/damonshetty/thebigideas-web:abcdef.')
param image string

@description('GitHub username that can read the GHCR package.')
param registryUsername string = 'damonshetty'

@secure()
@description('GitHub token with read:packages, used only so App Service can pull the private image. Supply at deploy time. Do not commit it.')
param registryPassword string

@secure()
@description('Supabase session pooler URL (port 5432). Supply at deploy time. Do not commit it.')
param databaseUrl string

@secure()
@description('Supabase project SSL CA (PEM). Used to verify the database certificate. Supply at deploy time. Do not commit it.')
param databaseSslCa string = ''

@secure()
@description('Payload secret. The same value used for npm run deploy:content. Supply at deploy time. Do not commit it.')
param payloadSecret string

@secure()
@description('Supabase Storage S3 access key id. Supply at deploy time. Do not commit it.')
param s3AccessKeyId string = ''

@secure()
@description('Supabase Storage S3 secret access key. Supply at deploy time. Do not commit it.')
param s3SecretAccessKey string = ''

@description('Public site URL. Changing the baked client URL also needs a new image build.')
param siteUrl string = 'https://thebigideas.org'

@description('Supabase Storage bucket name.')
param s3Bucket string = 'media'

@description('Supabase Storage S3 endpoint, for example https://YOUR_PROJECT_REF.storage.supabase.co/storage/v1/s3.')
param s3Endpoint string = ''

@description('Supabase Storage region, usually eu-west-2 for London.')
param s3Region string = 'eu-west-2'

@description('Keep the app loaded so the local embedding model stays in memory. B1 supports this.')
param alwaysOn bool = true

var suffix = take(uniqueString(resourceGroup().id), 6)
var tags = {
  application: 'thebigideas'
  environment: environmentName
  option: 'azure-appservice-b1'
  region: 'uksouth'
}
var planName = 'plan-${namePrefix}-${environmentName}-${suffix}'
var appName = 'app-${namePrefix}-${environmentName}-${suffix}'

resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: planName
  location: location
  kind: 'linux'
  tags: tags
  sku: {
    name: 'B1'
    tier: 'Basic'
    size: 'B1'
    family: 'B'
    capacity: 1
  }
  properties: {
    reserved: true
  }
}

// PORTFOLIO_MODE is on. noindex is set in the app (next.config.ts), not here.
// Azure OpenAI, live-model, Application Insights and GA keys are deliberately
// omitted so they stay unset.
var appSettings = [
  { name: 'DOCKER_REGISTRY_SERVER_URL', value: 'https://ghcr.io' }
  { name: 'DOCKER_REGISTRY_SERVER_USERNAME', value: registryUsername }
  { name: 'DOCKER_REGISTRY_SERVER_PASSWORD', value: registryPassword }
  { name: 'WEBSITES_PORT', value: '3000' }
  { name: 'PORT', value: '3000' }
  { name: 'WEBSITES_ENABLE_APP_SERVICE_STORAGE', value: 'false' }
  { name: 'DOCKER_ENABLE_CI', value: 'false' }
  { name: 'NODE_ENV', value: 'production' }
  { name: 'PORTFOLIO_MODE', value: 'true' }
  { name: 'NEXT_PUBLIC_SITE_URL', value: siteUrl }
  { name: 'TBI_CLIENT_IP_HEADER', value: 'x-forwarded-for' }
  { name: 'DATABASE_URL', value: databaseUrl }
  { name: 'DATABASE_SSL_CA', value: databaseSslCa }
  { name: 'PAYLOAD_SECRET', value: payloadSecret }
  { name: 'EMBEDDINGS_PROVIDER', value: 'local' }
  { name: 'EMBEDDINGS_CACHE_DIR', value: '/srv/app/.cache/transformers' }
  { name: 'EMBEDDINGS_OFFLINE', value: '1' }
  { name: 'S3_BUCKET', value: s3Bucket }
  { name: 'S3_ENDPOINT', value: s3Endpoint }
  { name: 'S3_REGION', value: s3Region }
  { name: 'S3_ACCESS_KEY_ID', value: s3AccessKeyId }
  { name: 'S3_SECRET_ACCESS_KEY', value: s3SecretAccessKey }
]

resource webApp 'Microsoft.Web/sites@2023-12-01' = {
  name: appName
  location: location
  kind: 'app,linux,container'
  tags: tags
  properties: {
    serverFarmId: plan.id
    reserved: true
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOCKER|${image}'
      alwaysOn: alwaysOn
      ftpsState: 'Disabled'
      http20Enabled: true
      minTlsVersion: '1.2'
      acrUseManagedIdentityCreds: false
      healthCheckPath: '/robots.txt'
      appSettings: appSettings
    }
  }
}

// Stop SCM (Kudu) and FTP publishing credentials, so app settings cannot be
// read with those credentials.
resource scmBasicAuth 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2023-12-01' = {
  parent: webApp
  name: 'scm'
  properties: {
    allow: false
  }
}

resource ftpBasicAuth 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2023-12-01' = {
  parent: webApp
  name: 'ftp'
  properties: {
    allow: false
  }
}

@description('App Service plan name.')
output planName string = plan.name

@description('Web app name.')
output webAppName string = webApp.name

@description('Default hostname. Custom domain is added later, by hand.')
output defaultHostName string = webApp.properties.defaultHostName
