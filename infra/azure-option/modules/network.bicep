// One possible option, not deployed. The chosen plan is in PR #5.

@description('Azure region. UK South for this option.')
param location string

@description('Virtual network name.')
param vnetName string

@description('Log Analytics workspace that receives network diagnostic logs.')
param logAnalyticsWorkspaceId string

@description('Tags applied to network resources.')
param tags object

// The public-cloud suffix is vault.azure.net. Offline PSRule returns it with a leading dot.
// Both forms become privatelink.vault.azure.net.
var keyVaultDnsSuffix = az.environment().suffixes.keyvaultDns
var keyVaultPrivateDnsZoneName = startsWith(keyVaultDnsSuffix, '.') ? 'privatelink${keyVaultDnsSuffix}' : 'privatelink.${keyVaultDnsSuffix}'

resource vnet 'Microsoft.Network/virtualNetworks@2024-05-01' = {
  name: vnetName
  location: location
  tags: tags
  properties: {
    addressSpace: {
      addressPrefixes: [
        '10.4.0.0/16'
      ]
    }
  }
}

resource appsSubnet 'Microsoft.Network/virtualNetworks/subnets@2024-05-01' = {
  parent: vnet
  name: 'snet-apps'
  properties: {
    addressPrefix: '10.4.0.0/27'
    delegations: [
      {
        name: 'container-apps'
        properties: {
          serviceName: 'Microsoft.App/environments'
        }
      }
    ]
  }
}

resource dbSubnet 'Microsoft.Network/virtualNetworks/subnets@2024-05-01' = {
  parent: vnet
  name: 'snet-db'
  properties: {
    addressPrefix: '10.4.1.0/28'
    delegations: [
      {
        name: 'postgres'
        properties: {
          serviceName: 'Microsoft.DBforPostgreSQL/flexibleServers'
        }
      }
    ]
  }
}

resource privateEndpointSubnet 'Microsoft.Network/virtualNetworks/subnets@2024-05-01' = {
  parent: vnet
  name: 'snet-private-endpoints'
  properties: {
    addressPrefix: '10.4.2.0/27'
    defaultOutboundAccess: false
  }
}

resource functionSubnet 'Microsoft.Network/virtualNetworks/subnets@2024-05-01' = {
  parent: vnet
  name: 'snet-func'
  properties: {
    addressPrefix: '10.4.3.0/26'
    delegations: [
      {
        name: 'functions'
        properties: {
          serviceName: 'Microsoft.Web/serverFarms'
        }
      }
    ]
  }
}

resource keyVaultDns 'Microsoft.Network/privateDnsZones@2024-06-01' = {
  name: keyVaultPrivateDnsZoneName
  location: 'global'
  tags: tags
}

resource keyVaultDnsLink 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2024-06-01' = {
  parent: keyVaultDns
  name: 'link-${vnetName}'
  location: 'global'
  properties: {
    registrationEnabled: false
    virtualNetwork: {
      id: vnet.id
    }
  }
}

resource vnetDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-analytics'
  scope: vnet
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

output vnetId string = vnet.id
output appsSubnetId string = appsSubnet.id
output dbSubnetId string = dbSubnet.id
output privateEndpointSubnetId string = privateEndpointSubnet.id
output functionSubnetId string = functionSubnet.id
output keyVaultPrivateDnsZoneId string = keyVaultDns.id
