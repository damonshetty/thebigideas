using SourceChecker;

namespace FreshnessMonitor;

/// <summary>
/// Paces every request the checker sends, including robots.txt.
/// The wait sits outside the per-request timeout, so a polite pause is not reported as a timeout.
/// </summary>
public sealed class PoliteHttpHandler : DelegatingHandler
{
    readonly HostRateLimiter _limiter;
    readonly SemaphoreSlim _slots;
    readonly TimeSpan _timeout;

    public PoliteHttpHandler(HttpMessageHandler inner, HostRateLimiter limiter, SemaphoreSlim slots, TimeSpan timeout)
        : base(inner)
    {
        _limiter = limiter;
        _slots = slots;
        _timeout = timeout;
    }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var host = request.RequestUri?.Host;
        if (!string.IsNullOrEmpty(host))
            await _limiter.WaitAsync(host, TimeSpan.Zero, cancellationToken).ConfigureAwait(false);

        await _slots.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(_timeout);
            return await base.SendAsync(request, timeout.Token).ConfigureAwait(false);
        }
        finally
        {
            _slots.Release();
        }
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) _slots.Dispose();
        base.Dispose(disposing);
    }
}
