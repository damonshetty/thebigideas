using System.Collections.Concurrent;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace SourceChecker;

public interface IClock
{
    DateTimeOffset UtcNow { get; }
    Task Delay(TimeSpan time, CancellationToken cancellationToken);
}

public sealed class SystemClock : IClock
{
    public DateTimeOffset UtcNow => DateTimeOffset.UtcNow;
    public Task Delay(TimeSpan time, CancellationToken cancellationToken) => Task.Delay(time, cancellationToken);
}

public sealed class HostRateLimiter
{
    readonly TimeSpan _interval;
    readonly IClock _clock;
    readonly ConcurrentDictionary<string, SemaphoreSlim> _gates = new(StringComparer.OrdinalIgnoreCase);
    readonly ConcurrentDictionary<string, DateTimeOffset> _next = new(StringComparer.OrdinalIgnoreCase);

    public HostRateLimiter(TimeSpan interval, IClock clock)
    {
        _interval = interval < TimeSpan.Zero ? TimeSpan.Zero : interval;
        _clock = clock;
    }

    public async Task WaitAsync(string host, TimeSpan extra, CancellationToken cancellationToken)
    {
        if (extra < TimeSpan.Zero) extra = TimeSpan.Zero;
        var gate = _gates.GetOrAdd(host, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            var now = _clock.UtcNow;
            var earliest = now + extra;
            if (_next.TryGetValue(host, out var scheduled) && scheduled > earliest) earliest = scheduled;
            var delay = earliest - now;
            if (delay > TimeSpan.Zero)
                await _clock.Delay(delay, cancellationToken).ConfigureAwait(false);
            _next[host] = _clock.UtcNow + _interval;
        }
        finally
        {
            gate.Release();
        }
    }
}

public interface IPageFetcher
{
    Task<PageSnapshot> FetchAsync(Uri url, CancellationToken cancellationToken);
}

public sealed class FetcherOptions
{
    public TimeSpan Timeout { get; init; } = TimeSpan.FromSeconds(15);
    public TimeSpan PerHostDelay { get; init; } = TimeSpan.FromSeconds(1);
    public int MaxBytes { get; init; } = 2_000_000;
    public string UserAgent { get; init; } = UserAgents.Product;
}

public static class UserAgents
{
    public const string Product = "TheBigIdeas-source-checker/1.0 (+https://thebigideas.org/about; bot; read-only)";
    public const string RobotsToken = "TheBigIdeas-source-checker";
}

public sealed class PageCache
{
    readonly string _directory;
    readonly IClock _clock;
    readonly TimeSpan _ttl;
    public const int Version = 1;

    public PageCache(string directory, IClock clock, TimeSpan? ttl = null)
    {
        _directory = directory;
        _clock = clock;
        _ttl = ttl ?? TimeSpan.FromHours(24);
    }

    public PageSnapshot? TryRead(string url)
    {
        var path = PathFor(url);
        if (!File.Exists(path)) return null;
        CacheEntry? entry;
        try
        {
            entry = JsonSerializer.Deserialize<CacheEntry>(File.ReadAllText(path));
        }
        catch (JsonException)
        {
            return null;
        }
        if (entry is null || entry.Version != Version || !entry.Cacheable) return null;
        if (_clock.UtcNow - entry.FetchedAt > _ttl) return null;
        return entry.ToSnapshot();
    }

    public void Write(string url, PageSnapshot snapshot)
    {
        if (!snapshot.Cacheable) return;
        Directory.CreateDirectory(_directory);
        var entry = CacheEntry.From(snapshot, _clock.UtcNow);
        File.WriteAllText(PathFor(url), JsonSerializer.Serialize(entry));
    }

    string PathFor(string url)
    {
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(url))).ToLowerInvariant();
        return Path.Combine(_directory, hash + ".json");
    }

    sealed class CacheEntry
    {
        public int Version { get; set; }
        public DateTimeOffset FetchedAt { get; set; }
        public bool Cacheable { get; set; }
        public PageSnapshot Snapshot { get; set; } = new();

        public static CacheEntry From(PageSnapshot snapshot, DateTimeOffset now) => new()
        {
            Version = PageCache.Version,
            FetchedAt = now,
            Cacheable = snapshot.Cacheable,
            Snapshot = snapshot with { FromCache = false },
        };

        public PageSnapshot ToSnapshot() => Snapshot with { FromCache = true };
    }
}

public static class Pages
{
    public static PageSnapshot Make(
        string url,
        FetchOutcome outcome,
        string? error,
        int? status = null,
        string? contentType = null,
        string? text = null,
        IReadOnlyList<string>? links = null,
        bool truncated = false,
        bool instructions = false,
        string? finalUrl = null,
        bool cacheable = true) => new()
    {
        RequestedUrl = url,
        FinalUrl = finalUrl ?? url,
        StatusCode = status,
        ContentType = contentType,
        Text = text ?? "",
        Outcome = outcome,
        Error = error,
        Truncated = truncated,
        ContainedInstructions = instructions,
        Links = links ?? Array.Empty<string>(),
        Cacheable = cacheable && outcome is not FetchOutcome.Timeout and not FetchOutcome.NetworkError and not FetchOutcome.RobotsUnreadable,
    };
}
