using System.Net;
using SourceChecker;

namespace FreshnessMonitor.Tests;

public class PoliteFetchTests
{
    [Fact]
    public async Task Same_host_waits_five_seconds_on_a_fake_clock()
    {
        var settings = Defaults();
        Assert.Equal(TimeSpan.FromSeconds(5), settings.PerHostInterval);
        var handler = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Samples.Text(HttpStatusCode.NotFound, "", request)
                : Samples.Text(HttpStatusCode.OK, Samples.Page("Ready."), request));
        var clock = new ManualClock();
        using var fetcher = new MonitorPageFetcher(handler, settings, clock);

        await fetcher.FetchAsync(new Uri("https://pace.test/one"), CancellationToken.None);
        await fetcher.FetchAsync(new Uri("https://pace.test/two"), CancellationToken.None);

        Assert.Equal([TimeSpan.FromSeconds(5), TimeSpan.FromSeconds(5)], clock.Delays);
        Assert.Equal(1, handler.Uris.Count(uri => uri.AbsolutePath == "/robots.txt"));
        Assert.Equal(2, handler.Uris.Count(uri => uri.AbsolutePath != "/robots.txt"));
    }

    [Fact]
    public async Task A_different_host_does_not_share_the_wait()
    {
        var handler = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Samples.Text(HttpStatusCode.NotFound, "", request)
                : Samples.Text(HttpStatusCode.OK, Samples.Page("Ready."), request));
        var clock = new ManualClock();
        using var fetcher = new MonitorPageFetcher(handler, Defaults(), clock);

        await fetcher.FetchAsync(new Uri("https://a.pace.test/one"), CancellationToken.None);
        await fetcher.FetchAsync(new Uri("https://b.pace.test/two"), CancellationToken.None);

        Assert.Equal([TimeSpan.FromSeconds(5), TimeSpan.FromSeconds(5)], clock.Delays);
    }

    [Fact]
    public async Task The_gap_follows_the_configured_interval()
    {
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "7",
        });
        var handler = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Samples.Text(HttpStatusCode.NotFound, "", request)
                : Samples.Text(HttpStatusCode.OK, Samples.Page("Ready."), request));
        var clock = new ManualClock();
        using var fetcher = new MonitorPageFetcher(handler, settings, clock);
        await fetcher.FetchAsync(new Uri("https://custom.test/one"), CancellationToken.None);
        Assert.Equal([TimeSpan.FromSeconds(7)], clock.Delays);
    }

    [Fact]
    public async Task Disallow_is_skipped_and_the_page_is_never_fetched()
    {
        var handler = Robots("""
            User-agent: *
            Disallow: /private
            """);
        using var fetcher = new MonitorPageFetcher(handler, Quiet(), new ManualClock());
        var denied = await fetcher.FetchAsync(new Uri("https://rules.test/private"), CancellationToken.None);
        var allowed = await fetcher.FetchAsync(new Uri("https://rules.test/open"), CancellationToken.None);

        Assert.Equal(FetchOutcome.RobotsDenied, denied.Outcome);
        Assert.Equal("skipped by robots.txt", denied.Error);
        Assert.Equal(FetchOutcome.Fetched, allowed.Outcome);
        Assert.DoesNotContain(handler.Uris, uri => uri.AbsolutePath == "/private");
        Assert.Contains(handler.Uris, uri => uri.AbsolutePath == "/open");
        Assert.Equal(1, handler.Uris.Count(uri => uri.AbsolutePath == "/robots.txt"));
    }

    [Fact]
    public async Task A_missing_robots_file_allows_the_page()
    {
        var handler = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Samples.Text(HttpStatusCode.NotFound, "", request)
                : Samples.Text(HttpStatusCode.OK, Samples.Page(Samples.Sentence), request));
        using var fetcher = new MonitorPageFetcher(handler, Quiet(), new ManualClock());
        var page = await fetcher.FetchAsync(new Uri("https://open.test/sheet"), CancellationToken.None);
        Assert.Equal(FetchOutcome.Fetched, page.Outcome);
        Assert.Contains(Samples.Sentence, page.Text, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Wildcard_rules_block_a_prefix_and_a_longer_allow_wins()
    {
        var handler = Robots("""
            User-agent: *
            Disallow: /secret*
            Allow: /secret/public
            """);
        using var fetcher = new MonitorPageFetcher(handler, Quiet(), new ManualClock());
        var secret = await fetcher.FetchAsync(new Uri("https://wild.test/secret/file"), CancellationToken.None);
        var longer = await fetcher.FetchAsync(new Uri("https://wild.test/secret/public"), CancellationToken.None);
        var other = await fetcher.FetchAsync(new Uri("https://wild.test/public"), CancellationToken.None);

        Assert.Equal(FetchOutcome.RobotsDenied, secret.Outcome);
        Assert.Equal("skipped by robots.txt", secret.Error);
        Assert.Equal(FetchOutcome.Fetched, longer.Outcome);
        Assert.Equal(FetchOutcome.Fetched, other.Outcome);
        Assert.DoesNotContain(handler.Uris, uri => uri.AbsolutePath == "/secret/file");
        Assert.Contains(handler.Uris, uri => uri.AbsolutePath == "/secret/public");
    }

    [Fact]
    public async Task User_agent_groups_follow_our_name_and_not_another_bot()
    {
        var handler = Robots("""
            User-agent: *
            Disallow: /everyone

            User-agent: OtherBot
            Disallow: /

            User-agent: TheBigIdeasSourceCheck
            Disallow: /staff*
            Allow: /staff/open
            """);
        using var fetcher = new MonitorPageFetcher(handler, Quiet(), new ManualClock());
        var staff = await fetcher.FetchAsync(new Uri("https://groups.test/staff/room"), CancellationToken.None);
        var opened = await fetcher.FetchAsync(new Uri("https://groups.test/staff/open"), CancellationToken.None);
        var star = await fetcher.FetchAsync(new Uri("https://groups.test/everyone"), CancellationToken.None);

        Assert.Equal(FetchOutcome.RobotsDenied, staff.Outcome);
        Assert.Equal("skipped by robots.txt", staff.Error);
        Assert.Equal(FetchOutcome.Fetched, opened.Outcome);
        Assert.Equal(FetchOutcome.Fetched, star.Outcome);
        Assert.DoesNotContain(handler.Uris, uri => uri.AbsolutePath == "/staff/room");
        Assert.Contains(handler.Uris, uri => uri.AbsolutePath == "/staff/open");
        Assert.Contains(handler.Uris, uri => uri.AbsolutePath == "/everyone");
        Assert.All(handler.UserAgents, agent => Assert.Equal(FreshnessSettings.ProductUserAgent, agent));
        Assert.DoesNotContain(handler.UserAgents, agent => agent.Contains("Mozilla", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task Every_request_sends_the_honest_user_agent()
    {
        var handler = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Samples.Text(HttpStatusCode.NotFound, "", request)
                : Samples.Text(HttpStatusCode.OK, Samples.Page("Ready."), request));
        using var fetcher = new MonitorPageFetcher(handler, Quiet(), new ManualClock());
        await fetcher.FetchAsync(new Uri("https://agent.test/page"), CancellationToken.None);
        Assert.NotEmpty(handler.UserAgents);
        Assert.All(handler.UserAgents, agent =>
        {
            Assert.Equal(FreshnessSettings.ProductUserAgent, agent);
            Assert.Contains("https://thebigideas.org/about/source-checks", agent, StringComparison.Ordinal);
        });
    }

    [Fact]
    public async Task A_timeout_is_retried_with_backoff_on_the_fake_clock()
    {
        var calls = 0;
        var handler = new ScriptedHandler(async (request, token) =>
        {
            if (request.RequestUri!.AbsolutePath == "/robots.txt")
                return Samples.Text(HttpStatusCode.NotFound, "", request);
            calls++;
            if (calls < 3)
                await Task.Delay(Timeout.Infinite, token);
            return Samples.Text(HttpStatusCode.OK, Samples.Page(Samples.Sentence), request);
        });
        var clock = new ManualClock();
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
            ["FRESHNESS_TIMEOUT_SECONDS"] = "1",
            ["FRESHNESS_MAX_RETRIES"] = "2",
            ["FRESHNESS_RETRY_BACKOFF_SECONDS"] = "2",
        });
        using var fetcher = new MonitorPageFetcher(handler, settings, clock);
        var started = DateTime.UtcNow;
        var page = await fetcher.FetchAsync(new Uri("https://slow.test/page"), CancellationToken.None);
        var elapsed = DateTime.UtcNow - started;

        Assert.Equal(FetchOutcome.Fetched, page.Outcome);
        Assert.Equal(3, calls);
        Assert.Equal([TimeSpan.FromSeconds(2), TimeSpan.FromSeconds(4)], clock.Delays);
        Assert.True(elapsed < TimeSpan.FromSeconds(8), $"backoff slept for real: {elapsed}");
    }

    [Fact]
    public async Task A_timeout_that_never_recovers_stays_a_timeout()
    {
        var calls = 0;
        var handler = new ScriptedHandler(async (request, token) =>
        {
            if (request.RequestUri!.AbsolutePath == "/robots.txt")
                return Samples.Text(HttpStatusCode.NotFound, "", request);
            calls++;
            await Task.Delay(Timeout.Infinite, token);
            return Samples.Text(HttpStatusCode.OK, "late", request);
        });
        var clock = new ManualClock();
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
            ["FRESHNESS_TIMEOUT_SECONDS"] = "1",
            ["FRESHNESS_MAX_RETRIES"] = "1",
            ["FRESHNESS_RETRY_BACKOFF_SECONDS"] = "2",
        });
        using var fetcher = new MonitorPageFetcher(handler, settings, clock);
        var page = await fetcher.FetchAsync(new Uri("https://stuck.test/page"), CancellationToken.None);
        Assert.Equal(FetchOutcome.Timeout, page.Outcome);
        Assert.Equal(2, calls);
        Assert.Equal([TimeSpan.FromSeconds(2)], clock.Delays);
    }

    [Fact]
    public async Task A_network_error_is_retried_and_a_block_is_not()
    {
        var networkCalls = 0;
        var network = new ScriptedHandler((request, _) =>
        {
            if (request.RequestUri!.AbsolutePath == "/robots.txt")
                return Samples.Text(HttpStatusCode.NotFound, "", request);
            networkCalls++;
            if (networkCalls < 3) throw new HttpRequestException("connection reset");
            return Samples.Text(HttpStatusCode.OK, Samples.Page(Samples.Sentence), request);
        });
        using (var fetcher = new MonitorPageFetcher(network, Quiet(), new ManualClock()))
        {
            var page = await fetcher.FetchAsync(new Uri("https://net.test/page"), CancellationToken.None);
            Assert.Equal(FetchOutcome.Fetched, page.Outcome);
            Assert.Equal(3, networkCalls);
        }

        foreach (var status in new[] { HttpStatusCode.Forbidden, HttpStatusCode.TooManyRequests })
        {
            var calls = 0;
            var blocked = new ScriptedHandler((request, _) =>
            {
                if (request.RequestUri!.AbsolutePath == "/robots.txt")
                    return Samples.Text(HttpStatusCode.NotFound, "", request);
                calls++;
                return Samples.Text(status, "no", request);
            });
            using var fetcher = new MonitorPageFetcher(blocked, Quiet(), new ManualClock());
            var page = await fetcher.FetchAsync(new Uri("https://block.test/page"), CancellationToken.None);
            Assert.Equal(FetchOutcome.Blocked, page.Outcome);
            Assert.Equal(1, calls);
        }
    }

    [Fact]
    public async Task Only_one_fetch_runs_when_the_cap_is_one()
    {
        var current = 0;
        var max = 0;
        var started = 0;
        var firstEntered = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var release = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var handler = new ScriptedHandler(async (request, token) =>
        {
            var now = Interlocked.Increment(ref current);
            Interlocked.Increment(ref started);
            int seen;
            do { seen = Volatile.Read(ref max); }
            while (now > seen && Interlocked.CompareExchange(ref max, now, seen) != seen);
            firstEntered.TrySetResult();
            try
            {
                await release.Task.WaitAsync(token);
                return request.RequestUri!.AbsolutePath == "/robots.txt"
                    ? Samples.Text(HttpStatusCode.NotFound, "", request)
                    : Samples.Text(HttpStatusCode.OK, Samples.Page(Samples.Sentence), request);
            }
            finally
            {
                Interlocked.Decrement(ref current);
            }
        });
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["FRESHNESS_GLOBAL_CONCURRENCY"] = "1",
            ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
            ["FRESHNESS_TIMEOUT_SECONDS"] = "30",
            ["FRESHNESS_MAX_RETRIES"] = "0",
        });
        using var fetcher = new MonitorPageFetcher(handler, settings, new ManualClock());
        var first = fetcher.FetchAsync(new Uri("https://a.cap.test/page"), CancellationToken.None);
        var second = fetcher.FetchAsync(new Uri("https://b.cap.test/page"), CancellationToken.None);
        await firstEntered.Task.WaitAsync(TimeSpan.FromSeconds(5));
        await Task.Delay(400);
        Assert.Equal(1, Volatile.Read(ref started));
        Assert.Equal(1, Volatile.Read(ref max));
        release.TrySetResult();
        var done = Task.WhenAll(first, second);
        var finished = await Task.WhenAny(done, Task.Delay(TimeSpan.FromSeconds(10)));
        Assert.Same(done, finished);
        await done;
        Assert.Equal(1, max);
        Assert.Equal(FetchOutcome.Fetched, first.Result.Outcome);
        Assert.Equal(FetchOutcome.Fetched, second.Result.Outcome);
    }

    static FreshnessSettings Defaults() => FreshnessSettings.FromEnvironment(new Dictionary<string, string?>());

    static FreshnessSettings Quiet() => FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
    {
        ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
        ["FRESHNESS_MAX_RETRIES"] = "2",
        ["FRESHNESS_TIMEOUT_SECONDS"] = "5",
    });

    static ScriptedHandler Robots(string rules) => new((request, _) =>
        request.RequestUri!.AbsolutePath == "/robots.txt"
            ? Samples.Text(HttpStatusCode.OK, rules, request)
            : Samples.Text(HttpStatusCode.OK, Samples.Page(Samples.Sentence), request));
}
