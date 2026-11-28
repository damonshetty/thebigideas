// One possible option, not deployed. The chosen plan is in PR #5.

@description('Private endpoint name.')
param name string

@description('Azure region. UK South for this option.')
param location string

@description('Subnet that holds private endpoints.')
param subnetId string

@description('Resource id of the service this endpoint connects to.')
param targetResourceId string

@description('Private Link group id, for example vault.')
param groupId string

@description('Private DNS zone that maps the service name inside the virtual network.')
param privateDnsZoneId string

@description('Tags applied to the private endpoint.')
param tags object

resource endpoint 'Microsoft.Network/privateEndpoints@2024-05-01' = {
  name: name
  location: location
  tags: tags
  properties: {
    subnet: {
      id: subnetId
    }
    privateLinkServiceConnections: [
      {
        name: '${name}-connection'
        properties: {
          privateLinkServiceId: targetResourceId
          groupIds: [
            groupId
          ]
        }
      }
    ]
  }
}

resource dnsGroup 'Microsoft.Network/privateEndpoints/privateDnsZoneGroups@2024-05-01' = {
  parent: endpoint
  name: 'default'
  properties: {
    privateDnsZoneConfigs: [
      {
        name: 'default'
        properties: {
          privateDnsZoneId: privateDnsZoneId
        }
      }
    ]
  }
}
