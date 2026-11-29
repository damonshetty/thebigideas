// One possible option, not deployed. The chosen plan is in PR #5.

@description('Azure region. UK South for this option.')
param location string

@description('User-assigned managed identity name.')
param name string

@description('Tags applied to the identity.')
param tags object

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: name
  location: location
  tags: tags
}

output id string = identity.id
output name string = identity.name
output clientId string = identity.properties.clientId
output principalId string = identity.properties.principalId
