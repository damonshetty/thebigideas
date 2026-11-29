using Aspire.Hosting;
using Aspire.Hosting.ApplicationModel;
using Aspire.Hosting.Dotnet;
using Aspire.Hosting.JavaScript;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace TheBigIdeas.AppHost;

public sealed class TheBigIdeasStack
{
    public const string PostgresResourceName = "postgres";
    public const string DatabaseResourceName = PinnedImages.DatabaseName;
    public const string SiteResourceName = "site";
    public const string McpResourceName = "mcp";
    public const string AzuriteResourceName = "azurite";
    public const string SiteNpmScript = "dev:aspire";

    /// <summary>
    /// Ask the sources stays on the offline path. These values are not secrets.
    /// They override anything in app/.env, including a live Azure switch.
    /// </summary>
    public static IReadOnlyDictionary<string, string> OfflineEnvironment { get; } =
        new Dictionary<string, string>
        {
            ["ASK_SOURCES_PROVIDER"] = "mock",
            ["ASK_SOURCES_ALLOW_LIVE"] = "false",
            ["EMBEDDINGS_PROVIDER"] = "local",
            ["EMBEDDINGS_ALLOW_LIVE"] = "false",
            ["ASK_SOURCES_OTEL_EXPORTER"] = "local",
        };

    public const string GenAiCaptureVariable = "OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT";
    public const string GenAiCaptureOff = "false";

    public required IResourceBuilder<PostgresServerResource> Postgres { get; init; }
    public required IResourceBuilder<PostgresDatabaseResource> Database { get; init; }
    public IResourceBuilder<JavaScriptAppResource>? Site { get; init; }
    public required IResourceBuilder<DotnetProjectResource> Mcp { get; init; }
    public IResourceBuilder<ContainerResource>? Azurite { get; init; }

    static ValueTask<string?> ConnectionString(IResource resource, CancellationToken cancellationToken) =>
        ((IResourceWithConnectionString)resource).GetConnectionStringAsync(cancellationToken);

    public static TheBigIdeasStack AddTheBigIdeas(IDistributedApplicationBuilder builder, TheBigIdeasOptions? options = null)
    {
        ArgumentNullException.ThrowIfNull(builder);
        options ??= TheBigIdeasOptions.From(builder.Configuration);

        var root = RepositoryLayout.RootFrom(builder.AppHostDirectory);
        var password = builder.AddParameter("postgres-password", secret: true);
        var user = builder.AddParameter(
            "postgres-user",
            value: PinnedImages.PostgresUser,
            publishValueAsDefault: false,
            secret: false);

        int? postgresPort = options.PostgresHostPort > 0 ? options.PostgresHostPort : null;
        var postgres = builder.AddPostgres(PostgresResourceName, user, password, postgresPort)
            .WithPinnedImage(PinnedImages.PgVectorImage, PinnedImages.PgVectorTag, PinnedImages.PgVectorDigestHex);
        if (options.PersistPostgresData)
            postgres = postgres.WithDataVolume(PinnedImages.PostgresVolumeName);

        var database = postgres.AddDatabase(DatabaseResourceName, PinnedImages.DatabaseName);
        builder.Services.AddHealthChecks().Add(new HealthCheckRegistration(
            PgVectorHealth.Name,
            _ => new PgVectorHealthCheck(async cancellationToken =>
                await ConnectionString(database.Resource, cancellationToken).ConfigureAwait(false)),
            failureStatus: HealthStatus.Unhealthy,
            tags: null));
        database.WithHealthCheck(PgVectorHealth.Name);

        IResourceBuilder<JavaScriptAppResource>? site = null;
        if (options.IncludeSite)
        {
            var payloadSecret = builder.AddParameter("payload-secret", secret: true);
            int? sitePort = options.SiteHostPort > 0 ? options.SiteHostPort : null;
            site = builder.AddJavaScriptApp(SiteResourceName, Path.Combine(root, "app"), SiteNpmScript)
                .WithHttpEndpoint(port: sitePort, env: "PORT", name: "http")
                .WithHttpHealthCheck("/robots.txt")
                .WithEnvironment("PAYLOAD_SECRET", payloadSecret)
                .WithEnvironment(async context =>
                {
                    var connectionString = await ConnectionString(database.Resource, context.CancellationToken)
                        .ConfigureAwait(false);
                    context.EnvironmentVariables["DATABASE_URL"] = PostgresUrl.ToDatabaseUrl(connectionString ?? "");
                })
                .WithOfflineAskSources()
                .WithLocalOtlp(OtlpProtocol.HttpJson)
                .WaitFor(database);
        }

        var mcpToken = builder.AddParameter("mcp-token", secret: true);
        int? mcpPort = options.McpHostPort > 0 ? options.McpHostPort : null;
        var mcp = builder.AddDotnetProject(
                McpResourceName,
                Path.Combine(root, "mcp", "AskSources.Mcp", "AskSources.Mcp.csproj"),
                project => project.ExcludeLaunchProfile = true)
            .WithHttpEndpoint(port: mcpPort, env: "ASK_SOURCES_MCP_PORT", name: "http")
            .WithHttpHealthCheck("/health")
            .WithArgs("--http")
            .WithEnvironment("ASK_SOURCES_MCP_BIND", "127.0.0.1")
            .WithEnvironment("ASK_SOURCES_MCP_TOKEN", mcpToken)
            .WithEnvironment("ASK_SOURCES_ROOT", root)
            .WithOfflineAskSources()
            .WithLocalOtlp(OtlpProtocol.HttpProtobuf);

        // tools/source-checker is in the repo. This stack does not start it.
        // Add it here when its start command is wired, on the same port 5544 database.

        IResourceBuilder<ContainerResource>? azurite = null;
        if (options.IncludeAzurite)
        {
            azurite = builder.AddContainer(AzuriteResourceName, PinnedImages.AzuriteImage, PinnedImages.AzuriteTag)
                .WithPinnedImage(PinnedImages.AzuriteImage, PinnedImages.AzuriteTag, PinnedImages.AzuriteDigestHex)
                .WithArgs(
                    "--blobHost", "0.0.0.0",
                    "--queueHost", "0.0.0.0",
                    "--tableHost", "0.0.0.0",
                    "--location", "/data",
                    "--skipApiVersionCheck")
                .WithVolume(PinnedImages.AzuriteVolumeName, "/data")
                .WithHttpEndpoint(targetPort: 10000, name: "blob")
                .WithHttpEndpoint(targetPort: 10001, name: "queue")
                .WithHttpEndpoint(targetPort: 10002, name: "table");
        }

        return new TheBigIdeasStack
        {
            Postgres = postgres,
            Database = database,
            Site = site,
            Mcp = mcp,
            Azurite = azurite,
        };
    }
}

public static class TheBigIdeasStackExtensions
{
    public static TheBigIdeasStack AddTheBigIdeas(this IDistributedApplicationBuilder builder, TheBigIdeasOptions? options = null) =>
        TheBigIdeasStack.AddTheBigIdeas(builder, options);

    public static IResourceBuilder<T> WithPinnedImage<T>(this IResourceBuilder<T> builder, string image, string tag, string digestHex)
        where T : ContainerResource
    {
        ArgumentNullException.ThrowIfNull(builder);
        if (string.IsNullOrWhiteSpace(image))
            throw new InvalidOperationException("Container image name is empty.");
        if (string.IsNullOrWhiteSpace(tag) || tag.Contains("latest", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException($"Refusing floating image tag '{tag}'.");
        if (digestHex.StartsWith("sha256:", StringComparison.Ordinal) || digestHex.Length != 64 || digestHex.Any(ch => !Uri.IsHexDigit(ch)))
            throw new InvalidOperationException("Image digest must be 64 hex characters, without a sha256: prefix.");

        builder.WithImage(image, tag);
        var annotation = builder.Resource.Annotations.OfType<ContainerImageAnnotation>().Last();
        annotation.Registry = "";
        annotation.Image = image;
        // Tag and digest cannot both be stored. The digest is what gets pulled.
        // The named tag stays in PinnedImages so a person can see which release it is.
        annotation.SHA256 = digestHex;
        return builder;
    }

    public static IResourceBuilder<T> WithOfflineAskSources<T>(this IResourceBuilder<T> builder)
        where T : IResourceWithEnvironment
    {
        foreach (var (name, value) in TheBigIdeasStack.OfflineEnvironment)
            builder.WithEnvironment(name, value);
        return builder;
    }

    public static IResourceBuilder<T> WithLocalOtlp<T>(this IResourceBuilder<T> builder, OtlpProtocol protocol)
        where T : IResourceWithEnvironment
    {
        // HTTP, not gRPC on 4317. The annotation stays even when the dashboard is off,
        // and the environment variables are omitted so a missing viewer does not stop the program.
        builder.WithOtlpExporterIfEndpointAvailable(protocol);
        // Aspire turns message capture on in development. This stack does not record the question.
        builder.WithEnvironment(TheBigIdeasStack.GenAiCaptureVariable, TheBigIdeasStack.GenAiCaptureOff);
        return builder;
    }
}
