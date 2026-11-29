using Microsoft.Extensions.Configuration;

namespace TheBigIdeas.AppHost;

/// <summary>
/// Switches for the local stack. Defaults match a normal <c>dotnet run</c> on this machine.
/// Tests pass the same keys as arguments so they can leave the website off and avoid port 5544.
/// </summary>
public sealed class TheBigIdeasOptions
{
    public const string SectionName = "TheBigIdeas";

    public bool IncludeSite { get; init; } = true;

    public bool IncludeAzurite { get; init; }

    public bool PersistPostgresData { get; init; } = true;

    public int PostgresHostPort { get; init; } = PinnedImages.PostgresHostPort;

    public int SiteHostPort { get; init; } = PinnedImages.SiteHostPort;

    public int McpHostPort { get; init; } = PinnedImages.McpHostPort;

    public static TheBigIdeasOptions From(IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);
        var section = configuration.GetSection(SectionName);
        return new TheBigIdeasOptions
        {
            IncludeSite = section.GetValue("IncludeSite", true),
            IncludeAzurite = section.GetValue("IncludeAzurite", false),
            PersistPostgresData = section.GetValue("PersistPostgresData", true),
            PostgresHostPort = section.GetValue("PostgresHostPort", PinnedImages.PostgresHostPort),
            SiteHostPort = section.GetValue("SiteHostPort", PinnedImages.SiteHostPort),
            McpHostPort = section.GetValue("McpHostPort", PinnedImages.McpHostPort),
        };
    }
}
