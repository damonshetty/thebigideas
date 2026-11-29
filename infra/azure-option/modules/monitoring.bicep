// One possible option, not deployed. The chosen plan is in PR #5.

@description('Azure region. UK South for this option.')
param location string

@description('Log Analytics workspace name.')
param workspaceName string

@description('Application Insights component name.')
param appInsightsName string

@description('Azure Monitor workspace name. Holds OTLP metrics.')
param monitorWorkspaceName string

@description('Data collection endpoint name.')
param dataCollectionEndpointName string

@description('Data collection rule name.')
param dataCollectionRuleName string

@description('Object id of the user-assigned managed identity allowed to publish OTLP data.')
param identityPrincipalId string

@description('Tags applied to monitoring resources.')
param tags object

// Monitoring Metrics Publisher. Built-in role id published by Microsoft.
var monitoringMetricsPublisherRoleId = '3913510d-42f4-4e42-8a64-420c390055eb'

resource workspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: workspaceName
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
    features: {
      enableLogAccessUsingOnlyResourcePermissions: true
    }
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

resource monitorWorkspace 'Microsoft.Monitor/accounts@2023-04-03' = {
  name: monitorWorkspaceName
  location: location
  tags: tags
  properties: {
    publicNetworkAccess: 'Enabled'
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  kind: 'web'
  tags: tags
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: workspace.id
    IngestionMode: 'LogAnalytics'
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

resource dataCollectionEndpoint 'Microsoft.Insights/dataCollectionEndpoints@2024-03-11' = {
  name: dataCollectionEndpointName
  location: location
  tags: tags
  properties: {
    description: 'OTLP intake for The Big Ideas. One possible option, not deployed. The chosen plan is in PR #5.'
    networkAcls: {
      publicNetworkAccess: 'Enabled'
    }
  }
}

resource dataCollectionRule 'Microsoft.Insights/dataCollectionRules@2024-03-11' = {
  name: dataCollectionRuleName
  location: location
  tags: tags
  properties: {
    description: 'Routes OTLP traces and logs to Log Analytics and metrics to the Azure Monitor workspace. One possible option, not deployed. The chosen plan is in PR #5.'
    dataCollectionEndpointId: dataCollectionEndpoint.id
    references: {
      applicationInsights: [
        {
          name: 'applicationInsightsResource'
          resourceId: appInsights.id
        }
      ]
    }
    dataSources: {
      otelMetrics: [
        {
          name: 'otelMetricsDataSource'
          streams: [
            'Custom-Metrics-Otel'
          ]
          enrichWithResourceAttributes: [
            '*'
          ]
          enrichWithReference: 'applicationInsightsResource'
        }
      ]
      otelLogs: [
        {
          name: 'otelLogsDataSource'
          streams: [
            'Microsoft-OTel-Logs'
          ]
          enrichWithResourceAttributes: [
            '*'
          ]
          enrichWithReference: 'applicationInsightsResource'
          replaceResourceIdWithReference: true
        }
      ]
      otelTraces: [
        {
          name: 'otelTracesDataSource'
          streams: [
            'Microsoft-OTel-Traces-Spans'
            'Microsoft-OTel-Traces-Events'
            'Microsoft-OTel-Traces-Resources'
          ]
          enrichWithResourceAttributes: [
            '*'
          ]
          enrichWithReference: 'applicationInsightsResource'
          replaceResourceIdWithReference: true
        }
      ]
    }
    directDataSources: {
      otelMetrics: [
        {
          name: 'otelMetricsDirect'
          streams: [
            'Custom-Metrics-Otel'
          ]
          enrichWithResourceAttributes: [
            '*'
          ]
          enrichWithReference: 'applicationInsightsResource'
        }
      ]
      otelLogs: [
        {
          name: 'otelLogsDirect'
          streams: [
            'Microsoft-OTel-Logs'
          ]
          enrichWithResourceAttributes: [
            '*'
          ]
          enrichWithReference: 'applicationInsightsResource'
          replaceResourceIdWithReference: true
        }
      ]
      otelTraces: [
        {
          name: 'otelTracesDirect'
          streams: [
            'Microsoft-OTel-Traces-Spans'
            'Microsoft-OTel-Traces-Events'
            'Microsoft-OTel-Traces-Resources'
          ]
          enrichWithResourceAttributes: [
            '*'
          ]
          enrichWithReference: 'applicationInsightsResource'
          replaceResourceIdWithReference: true
        }
      ]
    }
    destinations: {
      monitoringAccounts: [
        {
          name: 'monitorWorkspace'
          accountResourceId: monitorWorkspace.id
        }
      ]
      logAnalytics: [
        {
          name: 'logAnalytics'
          workspaceResourceId: workspace.id
        }
      ]
    }
    dataFlows: [
      {
        streams: [
          'Custom-Metrics-Otel'
        ]
        destinations: [
          'monitorWorkspace'
        ]
      }
      {
        streams: [
          'Microsoft-OTel-Logs'
          'Microsoft-OTel-Traces-Spans'
          'Microsoft-OTel-Traces-Events'
          'Microsoft-OTel-Traces-Resources'
        ]
        destinations: [
          'logAnalytics'
        ]
      }
    ]
  }
}

resource publisher 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(dataCollectionRule.id, identityPrincipalId, monitoringMetricsPublisherRoleId)
  scope: dataCollectionRule
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', monitoringMetricsPublisherRoleId)
    principalId: identityPrincipalId
    principalType: 'ServicePrincipal'
  }
}

// logsIngestion.endpoint is an https URL with a trailing slash once the endpoint exists.
// Interpolation avoids uri(), which rejects the empty placeholder PSRule uses offline.
var tracesUrl = '${dataCollectionEndpoint.properties.logsIngestion.endpoint}datacollectionRules/${dataCollectionRule.properties.immutableId}/streams/Microsoft-OTel-Traces-Spans/otlp/v1/traces'

output workspaceId string = workspace.id
output workspaceName string = workspace.name
output appInsightsName string = appInsights.name
output dataCollectionRuleId string = dataCollectionRule.id
output otlpTracesUrl string = tracesUrl
