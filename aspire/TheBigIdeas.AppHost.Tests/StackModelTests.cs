using System.Text.Json;
using Aspire.Hosting;
using Aspire.Hosting.ApplicationModel;
using Aspire.Hosting.JavaScript;
using TheBigIdeas.AppHost;

namespace TheBigIdeas.AppHost.Tests;

public class StackModelTests
{
    [Fact]
    public void Default_stack_pins_postgres_waits_for_it_and_keeps_ask_offline()
    {
        var builder = NewBuilder();
        var stack = builder.AddTheBigIdeas(new TheBigIdeasOptions());

        var image = Image(stack.Postgres.Resource);
        Assert.Equal(PinnedImages.PgVectorImage, image.Image);
        Assert.Equal(PinnedImages.PgVectorDigestHex, image.SHA256);
        Assert.Null(image.Tag);
        Assert.Equal("", image.Registry);
        Assert.Equal("0.8.7-pg17-bookworm", PinnedImages.PgVectorTag);

        var endpoint = stack.Postgres.Resource.Annotations.OfType<EndpointAnnotation>().Single(item => item.Port == PinnedImages.PostgresHostPort);
        Assert.Equal(PinnedImages.PostgresHostPort, endpoint.Port);
        Assert.NotEqual(PinnedImages.ForbiddenOtlpGrpcPort, endpoint.Port);

        Assert.Contains(
            stack.Postgres.Resource.Annotations.OfType<ContainerMountAnnotation>(),
            item => item.Type == ContainerMountType.Volume && item.Source == PinnedImages.PostgresVolumeName);

        Assert.True(stack.Postgres.Resource.PasswordParameter.Secret);
        Assert.Contains(stack.Database.Resource.Annotations.OfType<HealthCheckAnnotation>(), item => item.Key == PgVectorHealth.Name);

        Assert.NotNull(stack.Site);
        Assert.Equal(TheBigIdeasStack.SiteNpmScript, stack.Site.Resource.Annotations.OfType<JavaScriptRunScriptAnnotation>().Single().ScriptName);
        Assert.Contains(
            stack.Site.Resource.Annotations.OfType<WaitAnnotation>(),
            wait => wait.Resource.Name == TheBigIdeasStack.DatabaseResourceName && wait.WaitType == WaitType.WaitUntilHealthy);
        Assert.Equal(OtlpProtocol.HttpJson, stack.Site.Resource.Annotations.OfType<OtlpExporterAnnotation>().Last().RequiredProtocol);
        Assert.Equal(PinnedImages.SiteHostPort, stack.Site.Resource.Annotations.OfType<EndpointAnnotation>().Single(item => item.Name == "http").Port);

        Assert.Equal(OtlpProtocol.HttpProtobuf, stack.Mcp.Resource.Annotations.OfType<OtlpExporterAnnotation>().Last().RequiredProtocol);
        Assert.Equal(PinnedImages.McpHostPort, stack.Mcp.Resource.Annotations.OfType<EndpointAnnotation>().Single(item => item.Name == "http").Port);
        Assert.Null(stack.Azurite);
        Assert.DoesNotContain(builder.Resources, resource => resource.Name == "source-checker");
        AssertNoFloatingImagesOrForbiddenPorts(builder);
        Assert.DoesNotContain(TheBigIdeasStack.OfflineEnvironment, pair => pair.Key.Contains("KEY", StringComparison.OrdinalIgnoreCase));
        Assert.Equal("mock", TheBigIdeasStack.OfflineEnvironment["ASK_SOURCES_PROVIDER"]);
        Assert.Equal("false", TheBigIdeasStack.OfflineEnvironment["ASK_SOURCES_ALLOW_LIVE"]);
        Assert.Equal("local", TheBigIdeasStack.OfflineEnvironment["ASK_SOURCES_OTEL_EXPORTER"]);
    }

    [Fact]
    public void Tests_can_skip_the_site_the_volume_and_the_fixed_port()
    {
        var builder = NewBuilder("TheBigIdeas:IncludeSite=false", "TheBigIdeas:PersistPostgresData=false", "TheBigIdeas:PostgresHostPort=0");
        var stack = builder.AddTheBigIdeas(TheBigIdeasOptions.From(builder.Configuration));

        Assert.Null(stack.Site);
        Assert.DoesNotContain(
            stack.Postgres.Resource.Annotations.OfType<ContainerMountAnnotation>(),
            item => item.Type == ContainerMountType.Volume && item.Source == PinnedImages.PostgresVolumeName);
        Assert.DoesNotContain(
            stack.Postgres.Resource.Annotations.OfType<EndpointAnnotation>(),
            item => item.Port == PinnedImages.PostgresHostPort);
    }

    [Fact]
    public void Azurite_is_optional_and_pinned()
    {
        var builder = NewBuilder("TheBigIdeas:IncludeAzurite=true", "TheBigIdeas:IncludeSite=false");
        var stack = builder.AddTheBigIdeas(TheBigIdeasOptions.From(builder.Configuration));

        Assert.NotNull(stack.Azurite);
        var image = Image(stack.Azurite.Resource);
        Assert.Equal(PinnedImages.AzuriteImage, image.Image);
        Assert.Equal(PinnedImages.AzuriteDigestHex, image.SHA256);
        Assert.Null(image.Tag);
        Assert.Equal("3.38.0", PinnedImages.AzuriteTag);
        Assert.Contains(
            stack.Azurite.Resource.Annotations.OfType<ContainerMountAnnotation>(),
            item => item.Type == ContainerMountType.Volume && item.Source == PinnedImages.AzuriteVolumeName);
        AssertNoFloatingImagesOrForbiddenPorts(builder);
    }

    [Fact]
    public void Pinned_image_refuses_a_floating_tag_and_a_prefixed_digest()
    {
        var builder = NewBuilder("TheBigIdeas:IncludeSite=false");
        var stack = builder.AddTheBigIdeas(TheBigIdeasOptions.From(builder.Configuration));
        Assert.Throws<InvalidOperationException>(() => stack.Postgres.WithPinnedImage(PinnedImages.PgVectorImage, "latest", PinnedImages.PgVectorDigestHex));
        Assert.Throws<InvalidOperationException>(() => stack.Postgres.WithPinnedImage(PinnedImages.PgVectorImage, PinnedImages.PgVectorTag, "sha256:" + PinnedImages.PgVectorDigestHex));
    }

    [Fact]
    public void Postgres_url_escapes_the_password_and_hides_a_bad_string()
    {
        var url = PostgresUrl.ToDatabaseUrl("Host=127.0.0.1;Port=5544;Username=postgres;Password=p@ss word;Database=thebigideas");
        Assert.Equal("postgresql://postgres:p%40ss%20word@127.0.0.1:5544/thebigideas", url);

        var error = Assert.Throws<InvalidOperationException>(() => PostgresUrl.ToDatabaseUrl("not a connection string"));
        Assert.DoesNotContain("not a connection string", error.Message);
    }

    [Fact]
    public void Pgvector_health_accepts_only_a_version_string()
    {
        Assert.True(PgVectorHealth.IsAvailable("0.8.7"));
        Assert.False(PgVectorHealth.IsAvailable(null));
        Assert.False(PgVectorHealth.IsAvailable(""));
        Assert.False(PgVectorHealth.IsAvailable(1));
    }

    [Fact]
    public void Repository_root_walks_up_from_this_test_and_rejects_a_stranger_path()
    {
        var root = RepositoryLayout.RootFrom(AppContext.BaseDirectory);
        Assert.True(File.Exists(Path.Combine(root, "app", "package.json")));
        Assert.Contains("\"dev:aspire\"", File.ReadAllText(Path.Combine(root, "app", "package.json")));
        Assert.Throws<InvalidOperationException>(() => RepositoryLayout.RootFrom(Path.GetTempPath()));
    }

    [Fact]
    public void Committed_settings_have_placeholders_only()
    {
        var root = RepositoryLayout.RootFrom(AppContext.BaseDirectory);
        var appHost = Path.Combine(root, "aspire", "TheBigIdeas.AppHost");
        var settings = File.ReadAllText(Path.Combine(appHost, "appsettings.json"));
        var launch = File.ReadAllText(Path.Combine(appHost, "Properties", "launchSettings.json"));
        Assert.DoesNotContain("postgres-password", settings);
        Assert.DoesNotContain("payload-secret", settings);
        Assert.DoesNotContain("mcp-token", settings);
        Assert.DoesNotContain("4317", settings);
        Assert.DoesNotContain("4317", launch);
        Assert.Contains("127.0.0.1:18890", settings);
        Assert.Contains("127.0.0.1:18889", launch);

        using var example = JsonDocument.Parse(File.ReadAllText(Path.Combine(appHost, "secrets.example.json")));
        foreach (var value in example.RootElement.GetProperty("Parameters").EnumerateObject())
            Assert.StartsWith("choose-", value.Value.GetString());
    }

    static IDistributedApplicationBuilder NewBuilder(params string[] args) =>
        DistributedApplication.CreateBuilder(new DistributedApplicationOptions
        {
            Args = args,
            DisableDashboard = true,
            AssemblyName = typeof(TheBigIdeasStack).Assembly.GetName().Name,
        });

    static ContainerImageAnnotation Image(IResource resource) =>
        resource.Annotations.OfType<ContainerImageAnnotation>().Single();

    static void AssertNoFloatingImagesOrForbiddenPorts(IDistributedApplicationBuilder builder)
    {
        foreach (var resource in builder.Resources)
        {
            foreach (var image in resource.Annotations.OfType<ContainerImageAnnotation>())
            {
                Assert.NotEqual("latest", image.Tag);
                Assert.False(string.IsNullOrEmpty(image.SHA256));
                Assert.DoesNotContain("sha256:", image.SHA256, StringComparison.Ordinal);
            }
            foreach (var endpoint in resource.Annotations.OfType<EndpointAnnotation>())
            {
                Assert.NotEqual(PinnedImages.ForbiddenOtlpGrpcPort, endpoint.Port);
                Assert.NotEqual(PinnedImages.ForbiddenOtlpGrpcPort, endpoint.TargetPort);
            }
        }
    }
}
