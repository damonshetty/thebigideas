using Microsoft.Extensions.Diagnostics.HealthChecks;
using Npgsql;

namespace TheBigIdeas.AppHost;

public static class PgVectorHealth
{
    public const string Name = "pgvector";

    public const string AvailableSql = "SELECT default_version FROM pg_available_extensions WHERE name = 'vector'";

    public const string CreateSql = "CREATE EXTENSION IF NOT EXISTS vector";

    public static bool IsAvailable(object? version) => version is string text && text.Length > 0;
}

/// <summary>
/// Runs in the AppHost, against the application database, after Postgres accepts connections.
/// A failure is reported without the exception text, because that text can contain the connection string.
/// </summary>
public sealed class PgVectorHealthCheck(Func<CancellationToken, Task<string?>> connectionString) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        try
        {
            var value = await connectionString(cancellationToken).ConfigureAwait(false);
            if (string.IsNullOrWhiteSpace(value))
                return HealthCheckResult.Unhealthy("Postgres connection string is not ready.");

            await using var connection = new NpgsqlConnection(value);
            await connection.OpenAsync(cancellationToken).ConfigureAwait(false);
            await using (var create = new NpgsqlCommand(PgVectorHealth.CreateSql, connection))
                await create.ExecuteNonQueryAsync(cancellationToken).ConfigureAwait(false);
            await using var query = new NpgsqlCommand(PgVectorHealth.AvailableSql, connection);
            var version = await query.ExecuteScalarAsync(cancellationToken).ConfigureAwait(false);
            if (!PgVectorHealth.IsAvailable(version))
                return HealthCheckResult.Unhealthy("pgvector is not available in this Postgres image.");
            return HealthCheckResult.Healthy();
        }
        catch (Exception)
        {
            return HealthCheckResult.Unhealthy("pgvector check failed.");
        }
    }
}
