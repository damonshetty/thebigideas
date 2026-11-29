using System.Net;

namespace SourceChecker.Tests;

public class FetchTests
{
    [Fact]
    public async Task Robots_disallow_does_not_fetch_the_page()
    {
        var handler = new ScriptedHandler((request, _) =>
        {
            if (request.RequestUri!.AbsolutePath == "/robots.txt")
                return Text(HttpStatusCode.OK, "User-agent: *\nDisallow: /\n", request);
            return Text(HttpStatusCode.OK, "<p>should not be read</p>", request);
        });
        using var fetcher = Fetcher(handler, delay: TimeSpan.Zero);
        var page = await fetcher.FetchAsync(new Uri("https://example.test/secret"), CancellationToken.None);
        Assert.Equal(FetchOutcome.RobotsDenied, page.Outcome);
        Assert.DoesNotContain(handler.Uris, uri => uri.AbsolutePath == "/secret");
    }

    [Fact]
    public async Task Missing_robots_file_still_allows_the_page()
    {
        var handler = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Text(HttpStatusCode.NotFound, "", request)
                : Text(HttpStatusCode.OK, "<p>The figure is 4.7 million deaths.</p>", request));
        using var fetcher = Fetcher(handler, delay: TimeSpan.Zero);
        var page = await fetcher.FetchAsync(new Uri("https://example.test/sheet"), CancellationToken.None);
        Assert.Equal(FetchOutcome.Fetched, page.Outcome);
        Assert.Contains("4.7 million", page.Text);
        Assert.Contains(handler.Uris, uri => uri.AbsolutePath == "/sheet");
    }

    [Fact]
    public async Task Not_found_timeout_block_and_private_hosts()
    {
        var missing = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Text(HttpStatusCode.NotFound, "", request)
                : Text(HttpStatusCode.NotFound, "gone", request));
        using (var fetcher = Fetcher(missing, delay: TimeSpan.Zero))
        {
            var page = await fetcher.FetchAsync(new Uri("https://example.test/gone"), CancellationToken.None);
            Assert.Equal(FetchOutcome.NotFound, page.Outcome);
            Assert.Equal(SupportStatus.SourceDead, DeterministicChecker.Evaluate(Sample(), page).Status);
        }

        var blocked = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Text(HttpStatusCode.NotFound, "", request)
                : Text(HttpStatusCode.Forbidden, "no", request));
        using (var fetcher = Fetcher(blocked, delay: TimeSpan.Zero))
        {
            var page = await fetcher.FetchAsync(new Uri("https://example.test/no"), CancellationToken.None);
            Assert.Equal(FetchOutcome.Blocked, page.Outcome);
            Assert.Equal(SupportStatus.NeedsALook, DeterministicChecker.Evaluate(Sample(), page).Status);
        }

        var slow = new ScriptedHandler(async (request, token) =>
        {
            if (request.RequestUri!.AbsolutePath == "/robots.txt")
                return Text(HttpStatusCode.NotFound, "", request);
            await Task.Delay(Timeout.Infinite, token);
            return Text(HttpStatusCode.OK, "late", request);
        });
        using (var fetcher = Fetcher(slow, delay: TimeSpan.Zero, timeout: TimeSpan.FromMilliseconds(200)))
        {
            var page = await fetcher.FetchAsync(new Uri("https://example.test/slow"), CancellationToken.None);
            Assert.Equal(FetchOutcome.Timeout, page.Outcome);
        }

        var local = new ScriptedHandler((request, _) => Text(HttpStatusCode.OK, "secret", request));
        using (var fetcher = Fetcher(local, delay: TimeSpan.Zero))
        {
            var page = await fetcher.FetchAsync(new Uri("http://127.0.0.1/secret"), CancellationToken.None);
            Assert.Equal(FetchOutcome.RefusedPrivateHost, page.Outcome);
            Assert.Empty(local.Uris);
            Assert.True(HostRules.IsPrivateIp(System.Net.IPAddress.Parse("10.1.2.3")));
            Assert.True(HostRules.IsPrivateIp(System.Net.IPAddress.Parse("192.168.1.9")));
            Assert.False(HostRules.IsPrivateIp(System.Net.IPAddress.Parse("8.8.8.8")));
        }
    }

    [Fact]
    public async Task Redirect_to_a_private_address_is_refused()
    {
        var handler = new ScriptedHandler((request, _) =>
        {
            if (request.RequestUri!.AbsolutePath == "/robots.txt")
                return Text(HttpStatusCode.NotFound, "", request);
            request.RequestUri = new Uri("http://127.0.0.1/hidden");
            return Text(HttpStatusCode.OK, "secret 4.7 million", request);
        });
        using var fetcher = Fetcher(handler, delay: TimeSpan.Zero);
        var page = await fetcher.FetchAsync(new Uri("https://example.test/jump"), CancellationToken.None);
        Assert.Equal(FetchOutcome.RefusedPrivateHost, page.Outcome);
        Assert.DoesNotContain("4.7", page.Text);
    }

    [Fact]
    public async Task Second_fetch_uses_the_cache_and_sends_the_user_agent()
    {
        var handler = new ScriptedHandler((request, _) =>
        {
            Assert.Contains("TheBigIdeas-source-checker", request.Headers.UserAgent.ToString(), StringComparison.Ordinal);
            return request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Text(HttpStatusCode.NotFound, "", request)
                : Text(HttpStatusCode.OK, "<p>Cached sentence about penicillin research for the checker.</p>", request);
        });
        var cacheDir = Path.Combine(Path.GetTempPath(), "source-checker-cache-" + Guid.NewGuid().ToString("n"));
        var clock = new ManualClock();
        var cache = new PageCache(cacheDir, clock);
        using var fetcher = new PolitePageFetcher(handler, new FetcherOptions { PerHostDelay = TimeSpan.Zero, Timeout = TimeSpan.FromSeconds(5) }, cache, clock);
        var first = await fetcher.FetchAsync(new Uri("https://example.test/cached"), CancellationToken.None);
        var calls = handler.Uris.Count;
        var second = await fetcher.FetchAsync(new Uri("https://example.test/cached"), CancellationToken.None);
        Assert.False(first.FromCache);
        Assert.True(second.FromCache);
        Assert.Equal(calls, handler.Uris.Count);
        clock.UtcNow = clock.UtcNow.AddHours(25);
        Assert.Null(cache.TryRead("https://example.test/cached"));
    }

    [Fact]
    public async Task Crawl_delay_is_waited_without_sleeping_for_real()
    {
        var handler = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Text(HttpStatusCode.OK, "User-agent: *\nDisallow:\nCrawl-delay: 5\n", request)
                : Text(HttpStatusCode.OK, "<p>Ready.</p>", request));
        var clock = new ManualClock();
        using var fetcher = new PolitePageFetcher(handler, new FetcherOptions { PerHostDelay = TimeSpan.FromMilliseconds(0), Timeout = TimeSpan.FromSeconds(5) }, null, clock);
        var page = await fetcher.FetchAsync(new Uri("https://example.test/ready"), CancellationToken.None);
        Assert.Equal(FetchOutcome.Fetched, page.Outcome);
        Assert.Contains(clock.Delays, delay => delay == TimeSpan.FromSeconds(5));
    }

    static PolitePageFetcher Fetcher(HttpMessageHandler handler, TimeSpan delay, TimeSpan? timeout = null) =>
        new(handler, new FetcherOptions { PerHostDelay = delay, Timeout = timeout ?? TimeSpan.FromSeconds(5) }, null, new ManualClock());

    static HttpResponseMessage Text(HttpStatusCode status, string body, HttpRequestMessage request) =>
        new(status) { Content = new StringContent(body), RequestMessage = request };

    static StoredFact Sample() => new()
    {
        Id = 1,
        Field = "Example",
        Value = "A stored sentence that is long enough to count as the quotation we would look for.",
        SourceUrl = "https://example.test/gone",
        SourceType = "official",
        CheckedOn = "2026-11-06",
    };

    sealed class ManualClock : IClock
    {
        public DateTimeOffset UtcNow { get; set; } = new(2026, 11, 28, 12, 0, 0, TimeSpan.Zero);
        public List<TimeSpan> Delays { get; } = [];
        public Task Delay(TimeSpan time, CancellationToken cancellationToken)
        {
            Delays.Add(time);
            UtcNow += time;
            return Task.CompletedTask;
        }
    }

    sealed class ScriptedHandler : HttpMessageHandler
    {
        readonly Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> _handle;
        public List<Uri> Uris { get; } = [];

        public ScriptedHandler(Func<HttpRequestMessage, CancellationToken, HttpResponseMessage> handle)
            : this((request, token) => Task.FromResult(handle(request, token))) { }

        public ScriptedHandler(Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> handle) => _handle = handle;

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Uris.Add(request.RequestUri!);
            return await _handle(request, cancellationToken);
        }
    }
}
