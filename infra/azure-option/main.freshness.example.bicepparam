// One possible option, not deployed. The chosen plan is in PR #5.
// Example only. Same as main.example.bicepparam, with the optional freshness monitor flag on.
// Secret values are read from the shell at deploy time and are not stored in this file.

using './main.bicep'

param location = 'uksouth'
param namePrefix = 'tbi'
param environmentName = 'exam'
param deployFreshnessMonitor = true
param postgresAdminLogin = 'tbiadmin'
// Nil id. Not a person. Replace both lines before any deploy.
param postgresAadAdminObjectId = '00000000-0000-0000-0000-000000000000'
param postgresAadAdminName = 'replace-before-any-deploy'
// Empty only when the variable is unset. That is not a password. A real deploy must set the variable.
param postgresAdminPassword = readEnvironmentVariable('TBI_POSTGRES_ADMIN_PASSWORD', '')
param payloadSecret = readEnvironmentVariable('TBI_PAYLOAD_SECRET', '')
param mcpToken = readEnvironmentVariable('TBI_MCP_TOKEN', '')
param imageTag = 'not-deployed'
param webMinReplicas = 0
param mcpMinReplicas = 0
