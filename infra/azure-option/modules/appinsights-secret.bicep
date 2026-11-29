// One possible option, not deployed. The chosen plan is in PR #5.

@description('Key Vault that will hold the connection string.')
param keyVaultName string

@description('Application Insights component whose connection string is copied into the vault.')
param appInsightsName string

resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' existing = {
  name: appInsightsName
}

resource connectionStringSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'applicationinsights-connection-string'
  properties: {
    // The value is the Application Insights connection string property, not a literal and not a git secret.
    #disable-next-line use-secure-value-for-secure-inputs
    value: appInsights.properties.ConnectionString
  }
}
