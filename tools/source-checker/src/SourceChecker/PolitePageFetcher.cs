using System.Net;
using System.Text;

namespace SourceChecker;

public sealed class PolitePageFetcher : IPageFetcher, IDisposable
{
    readonly HttpClient _http;
    readonly bool _disposeHandler;
    readonly HttpMessageHandler _handler;
    readonly FetcherOptions _options;
    readonly PageCache? _cache;
    readonly HostRateLimiter _limiter;
    readonly Dictionary<string, RobotsRules?> _robots = new(StringComparer.OrdinalIgnoreCase);

    public PolitePageFetcher(HttpMessageHandler handler, FetcherOptions options, PageCache? cache, IClock clock, bool disposeHandler = false)
    {
        _handler = handler;
        _disposeHandler = disposeHandler;
        _options = options;
        _cache = cache;
        _limiter = new HostRateLimiter(options.PerHostDelay, clock);
        _http = new HttpClient(handler, disposeHandler: false)
        {
            Timeout = Timeout.InfiniteTimeSpan,
        };
        _http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", options.UserAgent);
        _http.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1");
    }

    public static PolitePageFetcher CreateLive(FetcherOptions options, PageCache? cache, IClock clock)
    {
        var sockets = new SocketsHttpHandler
        {
            AllowAutoRedirect = true,
            MaxAutomaticRedirections = 5,
            AutomaticDecompression = DecompressionMethods.All,
            ConnectCallback = HostRules.ConnectPublicAsync,
            PooledConnectionLifetime = TimeSpan.FromMinutes(2),
        };
        return new PolitePageFetcher(sockets, options, cache, clock, disposeHandler: true);
    }

    public async Task<PageSnapshot> FetchAsync(Uri url, CancellationToken cancellationToken)
    {
        if (!HostRules.IsHttp(url))
            return Pages.Make(url.AbsoluteUri, FetchOutcome.NetworkError, "The source address is not an http(s) URL.", cacheable: false);
        if (HostRules.IsPrivateHost(url.Host))
            return Pages.Make(url.AbsoluteUri, FetchOutcome.RefusedPrivateHost, "The address points at a private or local machine.");

        var cached = _cache?.TryRead(url.AbsoluteUri);
        if (cached is not null) return cached;

        var robots = await RobotsFor(url, cancellationToken).ConfigureAwait(false);
        if (robots is null)
        {
            var missed = Pages.Make(url.AbsoluteUri, FetchOutcome.RobotsUnreadable, "robots.txt could not be read, so the page was not fetched.", cacheable: false);
            return missed;
        }
        if (!robots.Allowed(_options.UserAgent, url.AbsolutePath))
        {
            var denied = Pages.Make(url.AbsoluteUri, FetchOutcome.RobotsDenied, "robots.txt asks this checker not to fetch the page.");
            _cache?.Write(url.AbsoluteUri, denied);
            return denied;
        }

        var crawl = TimeSpan.FromSeconds(robots.CrawlDelaySeconds(_options.UserAgent));
        await _limiter.WaitAsync(url.Host, crawl, cancellationToken).ConfigureAwait(false);
        var snapshot = await GetPage(url, cancellationToken).ConfigureAwait(false);
        _cache?.Write(url.AbsoluteUri, snapshot);
        return snapshot;
    }

    async Task<RobotsRules?> RobotsFor(Uri page, CancellationToken cancellationToken)
    {
        if (_robots.TryGetValue(page.Host, out var known)) return known;
        var robotsUri = new Uri(page.GetLeftPart(UriPartial.Authority) + "/robots.txt");
        try
        {
            using var response = await Send(robotsUri, cancellationToken).ConfigureAwait(false);
            if (response.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Gone)
            {
                _robots[page.Host] = RobotsRules.AllowAll;
                return RobotsRules.AllowAll;
            }
            if (!response.IsSuccessStatusCode)
            {
                _robots[page.Host] = null;
                return null;
            }
            var bytes = await ReadLimited(response, 512 * 1024, cancellationToken).ConfigureAwait(false);
            var rules = RobotsParser.Parse(Encoding.UTF8.GetString(bytes.Bytes));
            _robots[page.Host] = rules;
            return rules;
        }
        catch (PrivateAddressException)
        {
            _robots[page.Host] = null;
            return null;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or OperationCanceledException)
        {
            if (cancellationToken.IsCancellationRequested) throw;
            _robots[page.Host] = null;
            return null;
        }
    }

    async Task<PageSnapshot> GetPage(Uri url, CancellationToken cancellationToken)
    {
        try
        {
            using var response = await Send(url, cancellationToken).ConfigureAwait(false);
            var final = response.RequestMessage?.RequestUri ?? url;
            if (HostRules.IsPrivateHost(final.Host))
                return Pages.Make(url.AbsoluteUri, FetchOutcome.RefusedPrivateHost, "The page redirected to a private or local machine.", (int)response.StatusCode, finalUrl: final.AbsoluteUri);

            var status = (int)response.StatusCode;
            var media = response.Content.Headers.ContentType?.MediaType;
            var outcome = MapStatus(status);
            if (outcome != FetchOutcome.Fetched)
                return Pages.Make(url.AbsoluteUri, outcome, outcome == FetchOutcome.Blocked ? "The site refused the checker." : "The page could not be read.", status, media, finalUrl: final.AbsoluteUri);

            if (!IsText(media))
                return Pages.Make(url.AbsoluteUri, FetchOutcome.NonText, "The file is not a web page the checker can read.", status, media, finalUrl: final.AbsoluteUri);

            var body = await ReadLimited(response, _options.MaxBytes, cancellationToken).ConfigureAwait(false);
            var raw = Decode(body.Bytes, response);
            if (raw.StartsWith("%PDF", StringComparison.Ordinal) || (media ?? "").Contains("pdf", StringComparison.OrdinalIgnoreCase))
                return Pages.Make(url.AbsoluteUri, FetchOutcome.NonText, "The file is a PDF. The wording was not extracted.", status, media ?? "application/pdf", finalUrl: final.AbsoluteUri);

            var extracted = HtmlTextExtractor.Extract(raw, final);
            var instructions = InjectionScanner.ContainsInstructions(extracted.Text);
            return Pages.Make(url.AbsoluteUri, FetchOutcome.Fetched, null, status, media, extracted.Text, extracted.Links, body.Truncated, instructions, final.AbsoluteUri);
        }
        catch (PrivateAddressException)
        {
            return Pages.Make(url.AbsoluteUri, FetchOutcome.RefusedPrivateHost, "The address points at a private or local machine.", cacheable: true);
        }
        catch (TaskCanceledException)
        {
            if (cancellationToken.IsCancellationRequested) throw;
            return Pages.Make(url.AbsoluteUri, FetchOutcome.Timeout, "The site did not answer in time.", cacheable: false);
        }
        catch (HttpRequestException ex)
        {
            return Pages.Make(url.AbsoluteUri, FetchOutcome.NetworkError, Clean(ex.Message), cacheable: false);
        }
    }

    async Task<HttpResponseMessage> Send(Uri url, CancellationToken cancellationToken)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(_options.Timeout);
        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        return await _http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, timeout.Token).ConfigureAwait(false);
    }

    static async Task<(byte[] Bytes, bool Truncated)> ReadLimited(HttpResponseMessage response, int maxBytes, CancellationToken cancellationToken)
    {
        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken).ConfigureAwait(false);
        using var memory = new MemoryStream();
        var buffer = new byte[8192];
        var truncated = false;
        while (memory.Length <= maxBytes)
        {
            var read = await stream.ReadAsync(buffer, cancellationToken).ConfigureAwait(false);
            if (read == 0) break;
            var room = maxBytes + 1 - (int)memory.Length;
            var take = Math.Min(read, Math.Max(0, room));
            if (take > 0) memory.Write(buffer, 0, take);
            if (memory.Length > maxBytes)
            {
                truncated = true;
                break;
            }
        }
        var bytes = memory.ToArray();
        if (bytes.Length > maxBytes)
        {
            truncated = true;
            bytes = bytes[..maxBytes];
        }
        return (bytes, truncated);
    }

    static string Decode(byte[] bytes, HttpResponseMessage response)
    {
        var charset = response.Content.Headers.ContentType?.CharSet?.Trim().Trim('"');
        Encoding encoding;
        try
        {
            encoding = string.IsNullOrWhiteSpace(charset) ? Encoding.UTF8 : Encoding.GetEncoding(charset);
        }
        catch (ArgumentException)
        {
            encoding = Encoding.UTF8;
        }
        return encoding.GetString(bytes);
    }

    static FetchOutcome MapStatus(int status) => status switch
    {
        >= 200 and <= 299 => FetchOutcome.Fetched,
        401 or 403 or 407 or 429 or 451 => FetchOutcome.Blocked,
        404 or 410 => FetchOutcome.NotFound,
        >= 300 and <= 399 => FetchOutcome.Blocked,
        >= 500 and <= 599 => FetchOutcome.ServerError,
        _ => FetchOutcome.NetworkError,
    };

    static bool IsText(string? media)
    {
        if (string.IsNullOrWhiteSpace(media)) return true;
        media = media.ToLowerInvariant();
        if (media.Contains("pdf", StringComparison.Ordinal)) return false;
        if (media.StartsWith("image/", StringComparison.Ordinal)) return false;
        if (media.StartsWith("audio/", StringComparison.Ordinal) || media.StartsWith("video/", StringComparison.Ordinal)) return false;
        if (media.Contains("octet-stream", StringComparison.Ordinal)) return false;
        return true;
    }

    static string Clean(string message)
    {
        var line = message.Replace("\r", " ", StringComparison.Ordinal).Replace("\n", " ", StringComparison.Ordinal).Trim();
        return line.Length <= 180 ? line : line[..180];
    }

    public void Dispose()
    {
        _http.Dispose();
        if (_disposeHandler) _handler.Dispose();
    }
}
