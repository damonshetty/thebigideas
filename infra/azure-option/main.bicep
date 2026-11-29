// One possible option, not deployed. The chosen plan is in PR #5.

@description('Azure region. Default is UK South. One possible option, not deployed. The chosen plan is in PR #5.')
param location string = 'uksouth'

@description('Short lowercase prefix used in resource names. Letters and digits only. Example: tbi.')
@minLength(2)
@maxLength(6)
param namePrefix string

@description('Short environment name used in resource names. Letters and digits only. Example: exam, test, or prod.')
@minLength(2)
@maxLength(4)
param environmentName string

@description('Create the optional freshness monitor Function App. Default is no.')
param deployFreshnessMonitor bool = false

@description('PostgreSQL administrator login. This is a name, not a password.')
@minLength(1)
@maxLength(63)
param postgresAdminLogin string

@description('Microsoft Entra object id for a PostgreSQL administrator. The example is a nil id, not a person.')
param postgresAadAdminObjectId string

@description('Sign-in name for that Entra administrator. Not a secret.')
param postgresAadAdminName string

@secure()
@description('PostgreSQL administrator password. Supply at deploy time. Do not commit it.')
param postgresAdminPassword string

@secure()
@description('Payload secret. Supply at deploy time. Do not commit it.')
param payloadSecret string

@secure()
@description('Bearer token for the MCP server. Supply at deploy time. Do not commit it.')
param mcpToken string

@description('Database name on the PostgreSQL server.')
param databaseName string = 'thebigideas'

@description('PostgreSQL major version.')
@allowed([
  '16'
  '17'
])
param postgresVersion string = '16'

@description('Burstable SKU for the PostgreSQL server.')
@allowed([
  'Standard_B1ms'
  'Standard_B2s'
])
param postgresSkuName string = 'Standard_B1ms'

@description('PostgreSQL storage in GB.')
@minValue(32)
@maxValue(128)
param postgresStorageSizeGB int = 32

@description('Website image repository name inside the registry created here.')
param webImageRepository string = 'thebigideas-web'

@description('MCP image repository name inside the registry created here.')
param mcpImageRepository string = 'ask-sources-mcp'

@description('Image tag. This check does not pull or run an image.')
param imageTag string = 'not-deployed'

@description('Port the website container listens on.')
param webTargetPort int = 3000

@description('Minimum website replicas. Zero lets the site sleep.')
@minValue(0)
@maxValue(10)
param webMinReplicas int = 0

@description('Maximum website replicas.')
@minValue(1)
@maxValue(10)
param webMaxReplicas int = 2

@description('Minimum MCP replicas.')
@minValue(0)
@maxValue(5)
param mcpMinReplicas int = 0

@description('Maximum MCP replicas.')
@minValue(1)
@maxValue(5)
param mcpMaxReplicas int = 1

@description('Set PORTFOLIO_MODE on the website container.')
param portfolioMode bool = false

var suffix = take(uniqueString(resourceGroup().id), 6)
var tags = {
  application: 'thebigideas'
  environment: environmentName
  option: 'azure-hosting-option'
  status: 'not-deployed'
  'chosen-plan': 'pr-5'
}
var keyVaultName = 'kv-${namePrefix}-${environmentName}-${suffix}'
var identityName = 'id-${namePrefix}-${environmentName}-${suffix}'
var workspaceName = 'log-${namePrefix}-${environmentName}-${suffix}'
var appInsightsName = 'appi-${namePrefix}-${environmentName}-${suffix}'
var monitorWorkspaceName = 'amw-${namePrefix}-${environmentName}-${suffix}'
var dataCollectionEndpointName = 'dce-${namePrefix}-${environmentName}-${suffix}'
var dataCollectionRuleName = 'dcr-${namePrefix}-${environmentName}-${suffix}'
var registryName = 'cr${namePrefix}${environmentName}${suffix}'
var postgresServerName = 'psql-${namePrefix}-${environmentName}-${suffix}'
var postgresDnsZoneName = '${namePrefix}-${environmentName}-db.postgres.database.azure.com'
var containerEnvironmentName = 'cae-${namePrefix}-${environmentName}-${suffix}'
var webAppName = 'ca-web-${namePrefix}-${environmentName}-${suffix}'
var mcpAppName = 'ca-mcp-${namePrefix}-${environmentName}-${suffix}'
var vnetName = 'vnet-${namePrefix}-${environmentName}-${suffix}'
var storageAccountName = 'st${namePrefix}${environmentName}${suffix}'
var functionPlanName = 'plan-${namePrefix}-${environmentName}-${suffix}'
var functionAppName = 'func-${namePrefix}-${environmentName}-${suffix}'

module identity 'modules/identity.bicep' = {
  name: 'identity'
  params: {
    location: location
    name: identityName
    tags: tags
  }
}

module monitoring 'modules/monitoring.bicep' = {
  name: 'monitoring'
  params: {
    location: location
    workspaceName: workspaceName
    appInsightsName: appInsightsName
    monitorWorkspaceName: monitorWorkspaceName
    dataCollectionEndpointName: dataCollectionEndpointName
    dataCollectionRuleName: dataCollectionRuleName
    identityPrincipalId: identity.outputs.principalId
    tags: tags
  }
}

module network 'modules/network.bicep' = {
  name: 'network'
  params: {
    location: location
    vnetName: vnetName
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
    tags: tags
  }
}

module registry 'modules/registry.bicep' = {
  name: 'registry'
  params: {
    location: location
    name: registryName
    tags: tags
    identityPrincipalId: identity.outputs.principalId
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
  }
}

module postgres 'modules/postgres.bicep' = {
  name: 'postgres'
  params: {
    location: location
    serverName: postgresServerName
    privateDnsZoneName: postgresDnsZoneName
    databaseName: databaseName
    delegatedSubnetId: network.outputs.dbSubnetId
    vnetId: network.outputs.vnetId
    tags: tags
    version: postgresVersion
    skuName: postgresSkuName
    storageSizeGB: postgresStorageSizeGB
    administratorLogin: postgresAdminLogin
    administratorLoginPassword: postgresAdminPassword
    aadAdminObjectId: postgresAadAdminObjectId
    aadAdminName: postgresAadAdminName
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
  }
}

var databaseUrl = 'postgresql://${postgresAdminLogin}:${postgresAdminPassword}@${postgres.outputs.fqdn}:5432/${databaseName}?sslmode=require'

module keyVault 'modules/keyvault.bicep' = {
  name: 'keyvault'
  params: {
    location: location
    name: keyVaultName
    tags: tags
    identityPrincipalId: identity.outputs.principalId
    privateEndpointSubnetId: network.outputs.privateEndpointSubnetId
    privateDnsZoneId: network.outputs.keyVaultPrivateDnsZoneId
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
    postgresAdminPassword: postgresAdminPassword
    payloadSecret: payloadSecret
    mcpToken: mcpToken
    databaseUrl: databaseUrl
  }
}

module appInsightsSecret 'modules/appinsights-secret.bicep' = {
  name: 'appinsights-secret'
  params: {
    keyVaultName: keyVault.outputs.name
    appInsightsName: monitoring.outputs.appInsightsName
  }
}

module apps 'modules/container-apps.bicep' = {
  name: 'container-apps'
  params: {
    location: location
    environmentName: containerEnvironmentName
    webAppName: webAppName
    mcpAppName: mcpAppName
    infrastructureSubnetId: network.outputs.appsSubnetId
    identityId: identity.outputs.id
    registryLoginServer: registry.outputs.loginServer
    webImageRepository: webImageRepository
    mcpImageRepository: mcpImageRepository
    imageTag: imageTag
    webTargetPort: webTargetPort
    webMinReplicas: webMinReplicas
    webMaxReplicas: webMaxReplicas
    mcpMinReplicas: mcpMinReplicas
    mcpMaxReplicas: mcpMaxReplicas
    portfolioMode: portfolioMode
    keyVaultUri: keyVault.outputs.vaultUri
    otlpTracesUrl: monitoring.outputs.otlpTracesUrl
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
    tags: tags
  }
  dependsOn: [
    appInsightsSecret
  ]
}

module freshness 'modules/freshness.bicep' = if (deployFreshnessMonitor) {
  name: 'freshness'
  params: {
    location: location
    storageAccountName: storageAccountName
    planName: functionPlanName
    functionAppName: functionAppName
    identityId: identity.outputs.id
    identityClientId: identity.outputs.clientId
    identityPrincipalId: identity.outputs.principalId
    functionSubnetId: network.outputs.functionSubnetId
    keyVaultName: keyVault.outputs.name
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
    tags: tags
  }
  dependsOn: [
    appInsightsSecret
  ]
}

@description('Key Vault name. The URI is an output. Secret values are not.')
output keyVaultName string = keyVault.outputs.name

@description('Key Vault URI.')
output keyVaultUri string = keyVault.outputs.vaultUri

@description('PostgreSQL server name.')
output postgresServerName string = postgres.outputs.name

@description('PostgreSQL host name. The password is not included.')
output postgresFqdn string = postgres.outputs.fqdn

@description('Container Apps environment name.')
output containerAppsEnvironmentName string = apps.outputs.environmentName

@description('Website container app name.')
output webAppName string = apps.outputs.webAppName

@description('MCP container app name.')
output mcpAppName string = apps.outputs.mcpAppName

@description('Registry login server.')
output registryLoginServer string = registry.outputs.loginServer

@description('Application Insights component name.')
output applicationInsightsName string = monitoring.outputs.appInsightsName

@description('Log Analytics workspace name.')
output logAnalyticsWorkspaceName string = monitoring.outputs.workspaceName

@description('OTLP traces URL for the data collection rule. It does not contain a key.')
output otlpTracesUrl string = monitoring.outputs.otlpTracesUrl

@description('Freshness function app name, or empty when that flag is false.')
output freshnessFunctionName string = deployFreshnessMonitor ? freshness!.outputs.functionAppName : ''
