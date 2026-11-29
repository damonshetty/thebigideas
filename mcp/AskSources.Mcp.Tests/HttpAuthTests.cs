using System.Net;
using System.Net.Http.Headers;
using System.Text;
using Microsoft.AspNetCore.Builder;

namespace AskSources.Mcp.Tests;

public class HttpAuthTests
{
    const string Token = "right-token-value";

    [Fact]
    public async Task Missing_wrong_and_right_tokens()
    {
        await using var server = await RunningMcp.Start(Token);
        using var http = new HttpClient();

        var missing = await Post(http, server, bearer: null);
        Assert.Equal(HttpStatusCode.Unauthorized, missing.Status);
        Assert.DoesNotContain(Token, missing.Body);

        var wrong = await Post(http, server, bearer: "wrong-token-value");
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.Status);
        Assert.DoesNotContain(Token, wrong.Body);
        Assert.DoesNotContain("wrong-token-value", wrong.Body);

        var right = await Post(http, server, bearer: Token);
        Assert.True(right.Status == HttpStatusCode.OK, $"status {(int)right.Status} body {right.Body}");
        Assert.Contains("ask-sources", right.Body);
        Assert.DoesNotContain(Token, right.Body);

        var log = string.Join("\n", server.Log.Lines);
        Assert.Contains("\"result\":\"missing\"", log);
        Assert.Contains("\"result\":\"rejected\"", log);
        Assert.Contains("\"result\":\"accepted\"", log);
        Assert.DoesNotContain(Token, log);
        Assert.DoesNotContain("wrong-token-value", log);
    }

    [Fact]
    public async Task Rate_limit_applies_to_repeated_calls()
    {
        await using var server = await RunningMcp.Start(Token, ratePerMinute: 2);
        using var http = new HttpClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await Post(http, server, bearer: null)).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Post(http, server, bearer: null)).Status);
        var blocked = await Post(http, server, bearer: Token);
        Assert.Equal(HttpStatusCode.TooManyRequests, blocked.Status);
        Assert.Equal("60", blocked.RetryAfter);
        Assert.DoesNotContain(Token, blocked.Body);
        Assert.Contains("\"result\":\"rate_limited\"", string.Join("\n", server.Log.Lines));
    }

    [Fact]
    public async Task Health_is_open_and_does_not_echo_the_token()
    {
        await using var server = await RunningMcp.Start(Token);
        using var http = new HttpClient();
        var health = await http.GetAsync(server.BaseUrl + "/health");
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);
        var body = await health.Content.ReadAsStringAsync();
        Assert.Contains("ok", body);
        Assert.DoesNotContain(Token, body);

        var mcp = await http.GetAsync(server.BaseUrl + "/mcp");
        Assert.Equal(HttpStatusCode.Unauthorized, mcp.StatusCode);
        Assert.DoesNotContain(Token, await mcp.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Other_paths_are_not_the_mcp_endpoint()
    {
        await using var server = await RunningMcp.Start(Token);
        using var http = new HttpClient();
        var response = await http.GetAsync(server.BaseUrl + "/");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    static async Task<(HttpStatusCode Status, string Body, string? RetryAfter)> Post(HttpClient http, RunningMcp server, string? bearer)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, server.BaseUrl + "/mcp");
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("text/event-stream"));
        if (bearer is not null)
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearer);
        request.Content = new StringContent(
            """{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"test","version":"0"}}}""",
            Encoding.UTF8,
            "application/json");
        var response = await http.SendAsync(request);
        var body = await response.Content.ReadAsStringAsync();
        response.Headers.TryGetValues("Retry-After", out var retry);
        return (response.StatusCode, body, retry?.SingleOrDefault());
    }

    sealed class RunningMcp : IAsyncDisposable
    {
        public required WebApplication App { get; init; }
        public required string BaseUrl { get; init; }
        public required ListEventLog Log { get; init; }

        public static async Task<RunningMcp> Start(string token, int ratePerMinute = 60)
        {
            var log = new ListEventLog(token);
            var app = HttpTransportHost.Build(new HttpListenOptions
            {
                Token = token,
                BindAddress = "127.0.0.1",
                Port = 0,
                RatePerMinute = ratePerMinute,
            }, log, TimeProvider.System);
            await app.StartAsync();
            return new RunningMcp
            {
                App = app,
                BaseUrl = app.Urls.Single().TrimEnd('/'),
                Log = log,
            };
        }

        public async ValueTask DisposeAsync()
        {
            await App.StopAsync();
            await App.DisposeAsync();
        }
    }
}
