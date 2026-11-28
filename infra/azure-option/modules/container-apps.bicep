// One possible option, not deployed. The chosen plan is in PR #5.

@description('Azure region. UK South for this option.')
param location string

@description('Container Apps environment name.')
param environmentName string

@description('Container app name for the Next.js and Payload site.')
param webAppName string

@description('Container app name for the C# MCP server.')
param mcpAppName string

@description('Infrastructure subnet id delegated to Microsoft.App/environments.')
param infrastructureSubnetId string

@description('User-assigned managed identity resource id.')
param identityId string

@description('Container registry login server, from the registry resource. Not a hardcoded host.')
param registryLoginServer string

@description('Image repository name for the website.')
param webImageRepository string

@description('Image repository name for the MCP server.')
param mcpImageRepository string

@description('Image tag. The example value is not-deployed. This check does not pull an image.')
param imageTag string

@description('Port the website container listens on.')
param webTargetPort int

@description('Minimum website replicas. Zero means the site can sleep.')
param webMinReplicas int

@description('Maximum website replicas.')
param webMaxReplicas int

@description('Minimum MCP replicas.')
param mcpMinReplicas int

@description('Maximum MCP replicas.')
param mcpMaxReplicas int

@description('When true, the website container sets PORTFOLIO_MODE=true.')
param portfolioMode bool

@description('Key Vault URI from the vault resource, used only to build secret references.')
param keyVaultUri string

@description('OTLP traces URL built from the data collection endpoint. Not a secret.')
param otlpTracesUrl string

@description('Log Analytics workspace that receives environment and app diagnostics.')
param logAnalyticsWorkspaceId string

@description('Tags applied to the environment and the apps.')
param tags object

var webImage = '${registryLoginServer}/${webImageRepository}:${imageTag}'
var mcpImage = '${registryLoginServer}/${mcpImageRepository}:${imageTag}'
// vaultUri includes a trailing slash. Interpolation avoids uri(), which rejects the empty placeholder used by offline PSRule.
var payloadSecretUri = '${keyVaultUri}secrets/payload-secret'
var databaseUrlSecretUri = '${keyVaultUri}secrets/database-url'
var mcpTokenSecretUri = '${keyVaultUri}secrets/mcp-token'
var appInsightsSecretUri = '${keyVaultUri}secrets/applicationinsights-connection-string'

resource environment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: environmentName
  location: location
  tags: tags
  properties: {
    appLogsConfiguration: {
      destination: 'azure-monitor'
    }
    workloadProfiles: [
      {
        name: 'Consumption'
        workloadProfileType: 'Consumption'
      }
    ]
    vnetConfiguration: {
      internal: false
      infrastructureSubnetId: infrastructureSubnetId
    }
    zoneRedundant: false
    peerAuthentication: {
      mtls: {
        enabled: true
      }
    }
  }
}

resource web 'Microsoft.App/containerApps@2024-03-01' = {
  name: webAppName
  location: location
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identityId}': {}
    }
  }
  properties: {
    managedEnvironmentId: environment.id
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        targetPort: webTargetPort
        transport: 'http'
        allowInsecure: false
        traffic: [
          {
            latestRevision: true
            weight: 100
          }
        ]
      }
      registries: [
        {
          server: registryLoginServer
          identity: identityId
        }
      ]
      secrets: [
        {
          name: 'payload-secret'
          keyVaultUrl: payloadSecretUri
          identity: identityId
        }
        {
          name: 'database-url'
          keyVaultUrl: databaseUrlSecretUri
          identity: identityId
        }
        {
          name: 'applicationinsights-connection-string'
          keyVaultUrl: appInsightsSecretUri
          identity: identityId
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'web'
          image: webImage
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: [
            {
              name: 'NODE_ENV'
              value: 'production'
            }
            {
              name: 'PORT'
              value: string(webTargetPort)
            }
            {
              name: 'PORTFOLIO_MODE'
              value: portfolioMode ? 'true' : 'false'
            }
            {
              name: 'ASK_SOURCES_PROVIDER'
              value: 'mock'
            }
            {
              name: 'ASK_SOURCES_ALLOW_LIVE'
              value: 'false'
            }
            {
              name: 'EMBEDDINGS_PROVIDER'
              value: 'local'
            }
            {
              name: 'ASK_SOURCES_OTEL_EXPORTER'
              value: 'azure'
            }
            {
              name: 'ASK_SOURCES_AZURE_OTLP_TRACES_URL'
              value: otlpTracesUrl
            }
            {
              name: 'OTEL_EXPORTER_OTLP_TRACES_ENDPOINT'
              value: otlpTracesUrl
            }
            {
              name: 'OTEL_EXPORTER_OTLP_PROTOCOL'
              value: 'http/json'
            }
            {
              name: 'PAYLOAD_SECRET'
              secretRef: 'payload-secret'
            }
            {
              name: 'DATABASE_URL'
              secretRef: 'database-url'
            }
            {
              name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
              secretRef: 'applicationinsights-connection-string'
            }
          ]
          probes: [
            {
              type: 'Liveness'
              httpGet: {
                path: '/'
                port: webTargetPort
                scheme: 'HTTP'
              }
              initialDelaySeconds: 15
              periodSeconds: 30
              timeoutSeconds: 5
              failureThreshold: 3
              successThreshold: 1
            }
            {
              type: 'Readiness'
              httpGet: {
                path: '/'
                port: webTargetPort
                scheme: 'HTTP'
              }
              initialDelaySeconds: 5
              periodSeconds: 10
              timeoutSeconds: 5
              failureThreshold: 3
              successThreshold: 1
            }
          ]
        }
      ]
      scale: {
        minReplicas: webMinReplicas
        maxReplicas: webMaxReplicas
        rules: [
          {
            name: 'http'
            http: {
              metadata: {
                concurrentRequests: '10'
              }
            }
          }
        ]
      }
    }
  }
}

resource mcp 'Microsoft.App/containerApps@2024-03-01' = {
  name: mcpAppName
  location: location
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identityId}': {}
    }
  }
  properties: {
    managedEnvironmentId: environment.id
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: false
        targetPort: 8741
        transport: 'http'
        allowInsecure: false
        traffic: [
          {
            latestRevision: true
            weight: 100
          }
        ]
      }
      registries: [
        {
          server: registryLoginServer
          identity: identityId
        }
      ]
      secrets: [
        {
          name: 'mcp-token'
          keyVaultUrl: mcpTokenSecretUri
          identity: identityId
        }
        {
          name: 'applicationinsights-connection-string'
          keyVaultUrl: appInsightsSecretUri
          identity: identityId
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'mcp'
          image: mcpImage
          resources: {
            cpu: json('0.25')
            memory: '0.5Gi'
          }
          env: [
            {
              name: 'ASK_SOURCES_MCP_BIND'
              value: '0.0.0.0'
            }
            {
              name: 'ASK_SOURCES_MCP_PORT'
              value: '8741'
            }
            {
              name: 'ASK_SOURCES_PROVIDER'
              value: 'mock'
            }
            {
              name: 'ASK_SOURCES_ALLOW_LIVE'
              value: 'false'
            }
            {
              name: 'PORTFOLIO_MODE'
              value: 'true'
            }
            {
              name: 'ASK_SOURCES_OTEL_EXPORTER'
              value: 'azure'
            }
            {
              name: 'ASK_SOURCES_AZURE_OTLP_TRACES_URL'
              value: otlpTracesUrl
            }
            {
              name: 'OTEL_EXPORTER_OTLP_TRACES_ENDPOINT'
              value: otlpTracesUrl
            }
            {
              name: 'OTEL_EXPORTER_OTLP_PROTOCOL'
              value: 'http/protobuf'
            }
            {
              name: 'ASK_SOURCES_MCP_TOKEN'
              secretRef: 'mcp-token'
            }
            {
              name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
              secretRef: 'applicationinsights-connection-string'
            }
          ]
          probes: [
            {
              type: 'Liveness'
              tcpSocket: {
                port: 8741
              }
              initialDelaySeconds: 10
              periodSeconds: 30
              timeoutSeconds: 5
              failureThreshold: 3
            }
            {
              type: 'Readiness'
              tcpSocket: {
                port: 8741
              }
              initialDelaySeconds: 5
              periodSeconds: 10
              timeoutSeconds: 5
              failureThreshold: 3
            }
          ]
        }
      ]
      scale: {
        minReplicas: mcpMinReplicas
        maxReplicas: mcpMaxReplicas
      }
    }
  }
}

resource environmentDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-analytics'
  scope: environment
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      {
        categoryGroup: 'allLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

resource webDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-analytics'
  scope: web
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      {
        categoryGroup: 'allLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

resource mcpDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-analytics'
  scope: mcp
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      {
        categoryGroup: 'allLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

output environmentName string = environment.name
output webAppName string = web.name
output mcpAppName string = mcp.name
