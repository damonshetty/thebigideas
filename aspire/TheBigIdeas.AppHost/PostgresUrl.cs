using Npgsql;

namespace TheBigIdeas.AppHost;

/// <summary>
/// Turns the Npgsql connection string Aspire gives Postgres into the URL Payload expects.
/// The password is escaped so a character such as @ does not break the URL. The exception text
/// never includes the connection string.
/// </summary>
public static class PostgresUrl
{
    public static string ToDatabaseUrl(string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException("Postgres connection string is empty.");

        NpgsqlConnectionStringBuilder builder;
        try
        {
            builder = new NpgsqlConnectionStringBuilder(connectionString);
        }
        catch (ArgumentException)
        {
            throw new InvalidOperationException("Postgres connection string could not be read.");
        }

        if (string.IsNullOrWhiteSpace(builder.Host) || string.IsNullOrWhiteSpace(builder.Database))
            throw new InvalidOperationException("Postgres connection string is missing a host or database.");

        var user = Uri.EscapeDataString(builder.Username ?? "");
        var password = Uri.EscapeDataString(builder.Password ?? "");
        var host = builder.Host.Contains(':') ? $"[{builder.Host}]" : builder.Host;
        var database = Uri.EscapeDataString(builder.Database);
        var auth = password.Length == 0 ? user : $"{user}:{password}";
        return $"postgresql://{auth}@{host}:{builder.Port}/{database}";
    }
}
