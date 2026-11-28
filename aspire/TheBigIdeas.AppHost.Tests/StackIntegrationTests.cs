using System.Net;
using System.Security.Cryptography;
using Aspire.Hosting;
using Aspire.Hosting.ApplicationModel;
using Aspire.Hosting.Testing;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace TheBigIdeas.AppHost.Tests;

[CollectionDefinition("apphost")]
public sealed class AppHostCollection : ICollectionFixture<AppHostFixture>;

/// <summary>
/// Starts Postgres and the MCP server. The website is left out: booting Next.js and Payload
/// is a separate opt-in test, because it is too slow and too easy to flake on a fresh runner.
/// </summary>
public sealed class AppHostFixture : IAsyncLifetime
{
    static readonly TimeSpan StartupLimit = TimeSpan.FromMinutes(8);

    public DistributedApplication App { get; private set; } = null!;

    public async Task InitializeAsync()
    {
        using var timeout = new CancellationTokenSource(StartupLimit);
        var password = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
        var builder = await DistributedApplicationTestingBuilder.CreateAsync<Projects.TheBigIdeas_AppHost>(
            [
                "TheBigIdeas:IncludeSite=false",
                "TheBigIdeas:IncludeAzurite=false",
                "TheBigIdeas:PersistPostgresData=false",
                "TheBigIdeas:PostgresHostPort=0",
                "TheBigIdeas:McpHostPort=0",
                $"Parameters:postgres-password={password}",
                $"Parameters:mcp-token={token}",
            ],
            timeout.Token);
        App = await builder.BuildAsync(timeout.Token);
        await App.StartAsync(timeout.Token);
        await App.ResourceNotifications.WaitForResourceHealthyAsync(TheBigIdeas.AppHost.TheBigIdeasStack.DatabaseResourceName, timeout.Token);
        await App.ResourceNotifications.WaitForResourceHealthyAsync(TheBigIdeas.AppHost.TheBigIdeasStack.McpResourceName, timeout.Token);
    }

    public async Task DisposeAsync()
    {
        if (App is not null)
            await App.DisposeAsync().ConfigureAwait(false);
    }
}

[Collection("apphost")]
public class StackIntegrationTests(AppHostFixture fixture)
{
    [Fact]
    public async Task Postgres_is_healthy_and_pgvector_is_available()
    {
        var connectionString = await fixture.App.GetConnectionStringAsync(TheBigIdeas.AppHost.TheBigIdeasStack.DatabaseResourceName);
        Assert.False(string.IsNullOrWhiteSpace(connectionString));

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync();
        await using var available = new NpgsqlCommand(TheBigIdeas.AppHost.PgVectorHealth.AvailableSql, connection);
        var version = await available.ExecuteScalarAsync() as string;
        Assert.True(TheBigIdeas.AppHost.PgVectorHealth.IsAvailable(version));
        await using var installed = new NpgsqlCommand("SELECT extname FROM pg_extension WHERE extname = 'vector'", connection);
        Assert.Equal("vector", await installed.ExecuteScalarAsync());

        var model = fixture.App.Services.GetRequiredService<DistributedApplicationModel>();
        Assert.DoesNotContain(model.Resources, resource => resource.Name == TheBigIdeas.AppHost.TheBigIdeasStack.SiteResourceName);
    }

    [Fact]
    public async Task Mcp_health_responds_and_the_tool_path_stays_closed()
    {
        using var client = fixture.App.CreateHttpClient(TheBigIdeas.AppHost.TheBigIdeasStack.McpResourceName);
        using var health = await client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);
        Assert.Contains("ok", await health.Content.ReadAsStringAsync());

        using var mcp = await client.GetAsync("/mcp");
        Assert.Equal(HttpStatusCode.Unauthorized, mcp.StatusCode);
    }
}

/// <summary>
/// Opt-in. The default CI job excludes Category=FullSite.
/// `next dev`, npm install, and Payload migrate are too heavy to be the gate on every push.
/// </summary>
[Trait("Category", "FullSite")]
public class FullSiteTests
{
    [Fact]
    public async Task Site_home_returns_200_after_postgres_is_healthy()
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(12));
        var password = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
        var secret = Convert.ToHexString(RandomNumberGenerator.GetBytes(24)).ToLowerInvariant();
        var builder = await DistributedApplicationTestingBuilder.CreateAsync<Projects.TheBigIdeas_AppHost>(
            [
                "TheBigIdeas:IncludeSite=true",
                "TheBigIdeas:IncludeAzurite=false",
                "TheBigIdeas:PersistPostgresData=false",
                "TheBigIdeas:PostgresHostPort=0",
                "TheBigIdeas:SiteHostPort=0",
                "TheBigIdeas:McpHostPort=0",
                $"Parameters:postgres-password={password}",
                $"Parameters:payload-secret={secret}",
                $"Parameters:mcp-token={token}",
            ],
            timeout.Token);
        await using var app = await builder.BuildAsync(timeout.Token);
        await app.StartAsync(timeout.Token);
        await app.ResourceNotifications.WaitForResourceHealthyAsync("site", timeout.Token);

        using var client = app.CreateHttpClient("site");
        using var home = await client.GetAsync("/", timeout.Token);
        Assert.Equal(HttpStatusCode.OK, home.StatusCode);
    }
}
