using System.Collections.Concurrent;

namespace AskSources.Mcp;

/// <summary>
/// Fixed window of one minute, keyed by client address. The key is never a token.
/// </summary>
public sealed class RequestRateLimiter
{
    readonly int _limit;
    readonly ConcurrentDictionary<string, Queue<long>> _windows = new();

    public RequestRateLimiter(int perMinute)
    {
        _limit = perMinute;
    }

    public int Limit => _limit;

    public bool Allow(string key, long nowUnixMs)
    {
        if (_limit <= 0)
            return false;
        var window = _windows.GetOrAdd(string.IsNullOrEmpty(key) ? "unknown" : key, _ => new Queue<long>());
        lock (window)
        {
            var cutoff = nowUnixMs - 60_000;
            while (window.Count > 0 && window.Peek() <= cutoff)
                window.Dequeue();
            if (window.Count >= _limit)
                return false;
            window.Enqueue(nowUnixMs);
            return true;
        }
    }
}
