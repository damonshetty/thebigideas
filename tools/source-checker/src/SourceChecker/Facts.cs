using Npgsql;

namespace SourceChecker;

public sealed record FactQuery
{
    public bool IncludeExamples { get; init; }
    public string? IdeaSlug { get; init; }
    public int? Limit { get; init; }
}

public interface IFactSource
{
    Task<IReadOnlyList<StoredFact>> LoadAsync(FactQuery query, CancellationToken cancellationToken);
}

public static class FactSql
{
    public const string SelectFacts =
        """
        SELECT f.id,
               i.slug,
               i.title,
               COALESCE(i.is_example, false) AS is_example,
               f.field,
               f.kind::text AS kind,
               f.supports::text AS supports,
               f.value,
               f.unit,
               f.source_url,
               f.source_type::text AS source_type,
               to_char(f.checked_on AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS checked_on,
               f.status::text AS stored_status,
               f.source_note
        FROM facts f
        JOIN ideas i ON i.id = f.idea_id
        WHERE ($1::boolean OR COALESCE(i.is_example, false) = false)
          AND ($2::text IS NULL OR i.slug = $2)
        ORDER BY i.slug, f.id
        LIMIT $3
        """;
}

public static class ConnectionGuard
{
    public static string RequireReadOnly(string connectionString, bool allowRemote)
    {
        var builder = new NpgsqlConnectionStringBuilder(ToKeywords(connectionString));
        var host = HostRules.NormalHost(builder.Host);
        if (!allowRemote)
        {
            if (host is not ("127.0.0.1" or "localhost" or "::1"))
                throw new InvalidOperationException("Refusing a database that is not on this machine. The checker reads the local database on port 5544.");
            if (builder.Port != 5544)
                throw new InvalidOperationException("Refusing a database that is not on port 5544.");
        }
        var options = builder.Options ?? "";
        if (!options.Contains("default_transaction_read_only", StringComparison.OrdinalIgnoreCase))
        {
            const string set = "-c default_transaction_read_only=on";
            builder.Options = string.IsNullOrWhiteSpace(options) ? set : options + " " + set;
        }
        return builder.ConnectionString;
    }

    public static string ToKeywords(string connectionString)
    {
        var text = connectionString.Trim();
        if (!text.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
            && !text.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
            return text;

        var uri = new Uri(text);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.Trim('/')),
        };
        if (!string.IsNullOrEmpty(uri.UserInfo))
        {
            var parts = uri.UserInfo.Split(':', 2);
            if (parts[0].Length > 0) builder.Username = Uri.UnescapeDataString(parts[0]);
            if (parts.Length > 1) builder.Password = Uri.UnescapeDataString(parts[1]);
        }
        return builder.ConnectionString;
    }
}

public sealed class PostgresFactSource : IFactSource
{
    readonly string _connectionString;

    public PostgresFactSource(string connectionString) => _connectionString = connectionString;

    public async Task<IReadOnlyList<StoredFact>> LoadAsync(FactQuery query, CancellationToken cancellationToken)
    {
        var facts = new List<StoredFact>();
        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken).ConfigureAwait(false);
            await using (var readOnly = new NpgsqlCommand("SET default_transaction_read_only = on", connection))
                await readOnly.ExecuteNonQueryAsync(cancellationToken).ConfigureAwait(false);
            await using (var begin = new NpgsqlCommand("BEGIN READ ONLY", connection))
                await begin.ExecuteNonQueryAsync(cancellationToken).ConfigureAwait(false);
            try
            {
                await using var command = new NpgsqlCommand(FactSql.SelectFacts, connection);
                command.Parameters.AddWithValue(query.IncludeExamples);
                command.Parameters.AddWithValue((object?)query.IdeaSlug ?? DBNull.Value);
                var take = query.Limit is int limit && limit > 0 ? limit : 100_000;
                command.Parameters.AddWithValue(take);
                await using var reader = await command.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false);
                while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
                {
                    facts.Add(new StoredFact
                    {
                        Id = reader.GetInt32(reader.GetOrdinal("id")),
                        IdeaSlug = reader.GetString(reader.GetOrdinal("slug")),
                        IdeaTitle = reader.GetString(reader.GetOrdinal("title")),
                        IsExample = reader.GetBoolean(reader.GetOrdinal("is_example")),
                        Field = reader.GetString(reader.GetOrdinal("field")),
                        Kind = ReadString(reader, "kind") ?? "impact",
                        Supports = ReadString(reader, "supports"),
                        Value = ReadString(reader, "value"),
                        Unit = ReadString(reader, "unit"),
                        SourceUrl = reader.GetString(reader.GetOrdinal("source_url")),
                        SourceType = ReadString(reader, "source_type") ?? "",
                        CheckedOn = ReadString(reader, "checked_on") ?? "",
                        StoredStatus = ReadString(reader, "stored_status"),
                        SourceNote = ReadString(reader, "source_note"),
                    });
                }
            }
            finally
            {
                await using var done = new NpgsqlCommand("COMMIT", connection);
                try { await done.ExecuteNonQueryAsync(CancellationToken.None).ConfigureAwait(false); }
                catch (PostgresException) { /* The read is finished. A failed commit does not write facts. */ }
            }
        }
        catch (InvalidOperationException)
        {
            throw;
        }
        catch (Exception)
        {
            throw new InvalidOperationException("Could not read facts from the local database. Nothing was changed.");
        }
        return facts;
    }

    static string? ReadString(NpgsqlDataReader reader, string name)
    {
        var ordinal = reader.GetOrdinal(name);
        return reader.IsDBNull(ordinal) ? null : reader.GetString(ordinal);
    }
}

public sealed class FixtureFactSource : IFactSource
{
    readonly IReadOnlyList<StoredFact> _facts;

    public FixtureFactSource(string fixturesDirectory)
    {
        var path = Path.Combine(fixturesDirectory, "facts.json");
        var file = System.Text.Json.JsonSerializer.Deserialize<FactFile>(File.ReadAllText(path), JsonOptions.Read)
            ?? throw new InvalidOperationException("The fixture facts file is empty.");
        _facts = file.Facts;
    }

    public Task<IReadOnlyList<StoredFact>> LoadAsync(FactQuery query, CancellationToken cancellationToken)
    {
        IEnumerable<StoredFact> rows = _facts;
        if (!query.IncludeExamples) rows = rows.Where(fact => !fact.IsExample);
        if (!string.IsNullOrWhiteSpace(query.IdeaSlug))
            rows = rows.Where(fact => string.Equals(fact.IdeaSlug, query.IdeaSlug, StringComparison.OrdinalIgnoreCase));
        if (query.Limit is > 0 and var limit) rows = rows.Take(limit);
        return Task.FromResult<IReadOnlyList<StoredFact>>(rows.ToList());
    }

    sealed class FactFile
    {
        public List<StoredFact> Facts { get; set; } = [];
    }
}

public static class DatabaseUrl
{
    public static string? Resolve(IReadOnlyDictionary<string, string?> env, string repoRoot)
    {
        var direct = First(env, "SOURCE_CHECKER_DATABASE_URL", "DATABASE_URL");
        if (!string.IsNullOrWhiteSpace(direct)) return direct.Trim();
        var path = Path.Combine(repoRoot, "app", ".env");
        if (!File.Exists(path)) return null;
        foreach (var line in File.ReadLines(path))
        {
            var trimmed = line.Trim();
            if (trimmed.Length == 0 || trimmed.StartsWith('#')) continue;
            if (!trimmed.StartsWith("DATABASE_URL=", StringComparison.Ordinal)) continue;
            return trimmed["DATABASE_URL=".Length..].Trim().Trim('"');
        }
        return null;
    }

    public static string? First(IReadOnlyDictionary<string, string?> env, params string[] keys)
    {
        foreach (var key in keys)
        {
            if (env.TryGetValue(key, out var value) && !string.IsNullOrWhiteSpace(value)) return value;
        }
        return null;
    }
}
