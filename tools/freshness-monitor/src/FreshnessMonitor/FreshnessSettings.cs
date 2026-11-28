using System.Globalization;
using System.Text.Json;

namespace FreshnessMonitor;

/// <summary>
/// How one freshness check behaves. The weekly timer and the local HTTP check share this.
/// </summary>
public sealed record FreshnessSettings
{
    /// <summary>
    /// Honest agent string. The about page in the URL is a placeholder and does not exist yet.
    /// </summary>
    public const string ProductUserAgent =
        "TheBigIdeasSourceCheck/0.1 (+https://thebigideas.org/about/source-checks)";

    public const string DefaultSchedule = "0 0 6 * * 1";

    public string Schedule { get; init; } = DefaultSchedule;
    public TimeSpan PerHostInterval { get; init; } = TimeSpan.FromSeconds(5);
    public int GlobalConcurrency { get; init; } = 2;
    public TimeSpan Timeout { get; init; } = TimeSpan.FromSeconds(15);
    public int MaxRetries { get; init; } = 2;
    public TimeSpan RetryBackoff { get; init; } = TimeSpan.FromSeconds(2);
    public string UserAgent { get; init; } = ProductUserAgent;
    public int MaxBytes { get; init; } = 2_000_000;
    public bool IncludeExamples { get; init; }
    public string? IdeaSlug { get; init; }
    public int? Limit { get; init; }
    public bool AllowRemote { get; init; }
    public string? DatabaseUrl { get; init; }
    public string Storage { get; init; } = "blob";
    public string BlobContainer { get; init; } = "freshness-reports";
    public string? BlobConnectionString { get; init; }
    public string? ReportFolder { get; init; }

    public static FreshnessSettings FromEnvironment(IReadOnlyDictionary<string, string?> env)
    {
        var storage = (Value(env, "FRESHNESS_STORAGE") ?? "blob").Trim().ToLowerInvariant();
        if (storage is not ("blob" or "folder"))
            throw new InvalidOperationException("FRESHNESS_STORAGE must be blob or folder.");

        var container = Value(env, "FRESHNESS_BLOB_CONTAINER") ?? "freshness-reports";
        if (!IsContainerName(container))
            throw new InvalidOperationException("FRESHNESS_BLOB_CONTAINER is not a usable container name.");

        return new FreshnessSettings
        {
            Schedule = Value(env, "FreshnessSchedule") ?? DefaultSchedule,
            PerHostInterval = TimeSpan.FromSeconds(OptionalInt(env, "FRESHNESS_PER_HOST_INTERVAL_SECONDS", 5, minimum: 0)),
            GlobalConcurrency = OptionalInt(env, "FRESHNESS_GLOBAL_CONCURRENCY", 2, minimum: 1),
            Timeout = TimeSpan.FromSeconds(OptionalInt(env, "FRESHNESS_TIMEOUT_SECONDS", 15, minimum: 1)),
            MaxRetries = OptionalInt(env, "FRESHNESS_MAX_RETRIES", 2, minimum: 0),
            RetryBackoff = TimeSpan.FromSeconds(OptionalInt(env, "FRESHNESS_RETRY_BACKOFF_SECONDS", 2, minimum: 0)),
            UserAgent = UserAgentFrom(env),
            IncludeExamples = ExactlyTrue(env, "FRESHNESS_INCLUDE_EXAMPLES"),
            IdeaSlug = ConfiguredSlug(env),
            Limit = OptionalLimit(env),
            AllowRemote = ExactlyTrue(env, "SOURCE_CHECKER_ALLOW_REMOTE"),
            DatabaseUrl = First(env, "SOURCE_CHECKER_DATABASE_URL", "DATABASE_URL"),
            Storage = storage,
            BlobContainer = container,
            BlobConnectionString = First(env, "FRESHNESS_BLOB_CONNECTION", "AzureWebJobsStorage"),
            ReportFolder = Value(env, "FRESHNESS_REPORT_FOLDER"),
        };
    }

    public FreshnessSettings WithRequest(string body)
    {
        if (body.Length > 4000)
            throw new InvalidOperationException("The request body is too long.");
        RequestBody? parsed;
        try
        {
            parsed = JsonSerializer.Deserialize<RequestBody>(body, SourceChecker.JsonOptions.Read);
        }
        catch (JsonException)
        {
            throw new InvalidOperationException("The request body must be empty or a JSON object with idea and limit.");
        }
        if (parsed is null)
            throw new InvalidOperationException("The request body must be empty or a JSON object with idea and limit.");

        var idea = IdeaSlug;
        if (!string.IsNullOrWhiteSpace(parsed.Idea))
            idea = SlugOrNull(parsed.Idea) ?? throw new InvalidOperationException("idea must be the short name of one idea.");
        var limit = Limit;
        if (parsed.Limit is int requested)
        {
            if (requested is < 1 or > 100_000)
                throw new InvalidOperationException("limit must be a number from 1 to 100000.");
            limit = requested;
        }
        return this with { IdeaSlug = idea, Limit = limit };
    }

    public static bool ExactlyTrue(IReadOnlyDictionary<string, string?> env, string key) =>
        string.Equals(Value(env, key), "true", StringComparison.Ordinal);

    static string UserAgentFrom(IReadOnlyDictionary<string, string?> env)
    {
        var configured = Value(env, "FRESHNESS_USER_AGENT");
        if (configured is null) return ProductUserAgent;
        if (!configured.Contains("TheBigIdeasSourceCheck", StringComparison.Ordinal))
            throw new InvalidOperationException("FRESHNESS_USER_AGENT has to name TheBigIdeasSourceCheck. The checker does not pretend to be a browser.");
        return configured;
    }

    static string? ConfiguredSlug(IReadOnlyDictionary<string, string?> env)
    {
        var text = Value(env, "FRESHNESS_IDEA");
        if (text is null) return null;
        return SlugOrNull(text) ?? throw new InvalidOperationException("FRESHNESS_IDEA must be the short name of one idea.");
    }

    static string? SlugOrNull(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var slug = value.Trim();
        if (slug.Length > 80 || !slug.All(ch => char.IsAsciiLetterOrDigit(ch) || ch == '-'))
            return null;
        return slug;
    }

    static int? OptionalLimit(IReadOnlyDictionary<string, string?> env)
    {
        var text = Value(env, "FRESHNESS_LIMIT");
        if (text is null) return null;
        if (!int.TryParse(text, NumberStyles.None, CultureInfo.InvariantCulture, out var number) || number is < 1 or > 100_000)
            throw new InvalidOperationException("FRESHNESS_LIMIT must be a number from 1 to 100000.");
        return number;
    }

    static int OptionalInt(IReadOnlyDictionary<string, string?> env, string key, int fallback, int minimum)
    {
        var text = Value(env, key);
        if (text is null) return fallback;
        if (!int.TryParse(text, NumberStyles.None, CultureInfo.InvariantCulture, out var number) || number < minimum)
            throw new InvalidOperationException($"{key} must be a whole number of {minimum} or more.");
        return number;
    }

    static string? First(IReadOnlyDictionary<string, string?> env, params string[] keys)
    {
        foreach (var key in keys)
        {
            var value = Value(env, key);
            if (value is not null) return value;
        }
        return null;
    }

    static string? Value(IReadOnlyDictionary<string, string?> env, string key)
    {
        if (!env.TryGetValue(key, out var value)) return null;
        var trimmed = value?.Trim();
        return string.IsNullOrEmpty(trimmed) ? null : trimmed;
    }

    public static bool IsContainerName(string name)
    {
        if (name.Length is < 3 or > 63) return false;
        if (name[0] is not (>= 'a' and <= 'z' or >= '0' and <= '9')) return false;
        if (name[^1] == '-') return false;
        foreach (var ch in name)
        {
            if (ch is (>= 'a' and <= 'z') or (>= '0' and <= '9') or '-') continue;
            return false;
        }
        return true;
    }

    sealed class RequestBody
    {
        public string? Idea { get; set; }
        public int? Limit { get; set; }
    }
}
