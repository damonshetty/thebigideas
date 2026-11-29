using System.Net;
using SourceChecker;

namespace FreshnessMonitor;

/// <summary>
/// The checker's polite fetcher, with this monitor's pace, cap, and retries in front.
/// Robots rules, private-address refusal, and page reading stay in the checker.
/// </summary>
public sealed class MonitorPageFetcher : IPageFetcher, IDisposable
{
    readonly PolitePageFetcher _inner;
    readonly IClock _clock;
    readonly int _maxRetries;
    readonly TimeSpan _backoff;

    public MonitorPageFetcher(HttpMessageHandler inner, FreshnessSettings settings, IClock clock)
    {
        _clock = clock;
        _maxRetries = settings.MaxRetries;
        _backoff = settings.RetryBackoff;
        var slots = Math.Max(1, settings.GlobalConcurrency);
        var transport = new PoliteHttpHandler(
            inner,
            new HostRateLimiter(settings.PerHostInterval, clock),
            new SemaphoreSlim(slots, slots),
            settings.Timeout);
        _inner = new PolitePageFetcher(
            transport,
            new FetcherOptions
            {
                Timeout = Timeout.InfiniteTimeSpan,
                PerHostDelay = TimeSpan.Zero,
                UserAgent = settings.UserAgent,
                MaxBytes = settings.MaxBytes,
            },
            cache: null,
            clock,
            disposeHandler: true);
    }

    public static SocketsHttpHandler CreateLiveSockets() => new()
    {
        AllowAutoRedirect = true,
        MaxAutomaticRedirections = 5,
        AutomaticDecompression = DecompressionMethods.All,
        ConnectCallback = HostRules.ConnectPublicAsync,
        PooledConnectionLifetime = TimeSpan.FromMinutes(2),
    };

    public async Task<PageSnapshot> FetchAsync(Uri url, CancellationToken cancellationToken)
    {
        PageSnapshot? last = null;
        for (var attempt = 0; attempt <= _maxRetries; attempt++)
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (attempt > 0 && _backoff > TimeSpan.Zero)
            {
                var multiplier = Math.Pow(2, attempt - 1);
                var wait = TimeSpan.FromTicks((long)(_backoff.Ticks * multiplier));
                await _clock.Delay(wait, cancellationToken).ConfigureAwait(false);
            }
            last = await _inner.FetchAsync(url, cancellationToken).ConfigureAwait(false);
            if (last.Outcome is not (FetchOutcome.Timeout or FetchOutcome.NetworkError))
                break;
        }

        if (last!.Outcome == FetchOutcome.RobotsDenied)
            return last with { Error = "skipped by robots.txt" };
        return last;
    }

    public void Dispose() => _inner.Dispose();
}
