// One possible option, not deployed. The chosen plan is in PR #5.
// Example only. Secret values are read from the shell at deploy time and are not stored in this file.

using './main.bicep'

param location = 'uksouth'
param namePrefix = 'tbi'
param environmentName = 'exam'
param deployFreshnessMonitor = false
param postgresAdminLogin = 'tbiadmin'
// Nil id. Not a person. Replace both lines before any deploy.
param postgresAadAdminObjectId = '00000000-0000-0000-0000-000000000000'
param postgresAadAdminName = 'replace-before-any-deploy'
// Empty only when the variable is unset. That is not a password. A real deploy must set the variable.
param postgresAdminPassword = readEnvironmentVariable('TBI_POSTGRES_ADMIN_PASSWORD', '')
param payloadSecret = readEnvironmentVariable('TBI_PAYLOAD_SECRET', '')
param mcpToken = readEnvironmentVariable('TBI_MCP_TOKEN', '')
param databaseName = 'thebigideas'
param postgresVersion = '16'
param postgresSkuName = 'Standard_B1ms'
param postgresStorageSizeGB = 32
param webImageRepository = 'thebigideas-web'
param mcpImageRepository = 'ask-sources-mcp'
param imageTag = 'not-deployed'
param webTargetPort = 3000
param webMinReplicas = 0
param webMaxReplicas = 2
param mcpMinReplicas = 0
param mcpMaxReplicas = 1
param portfolioMode = false
