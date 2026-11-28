using System.Text;
using Microsoft.AspNetCore.Http;

namespace AskSources.Mcp;

/// <summary>
/// Local HTTP gate: rate limit, then bearer token. The token is never written to the log or the body.
/// </summary>
public sealed class HttpGuardMiddleware
{
    readonly RequestDelegate _next;
    readonly string? _token;
    readonly RequestRateLimiter _limiter;
    readonly TimeProvider _clock;
    readonly IEventLog _log;
    readonly string _path;

    public HttpGuardMiddleware(RequestDelegate next, HttpListenOptions options, RequestRateLimiter limiter, TimeProvider clock, IEventLog log)
    {
        _next = next;
        _token = options.Token;
        _limiter = limiter;
        _clock = clock;
        _log = log;
        _path = HttpListenOptions.McpPath;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var remote = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var now = _clock.GetUtcNow().ToUnixTimeMilliseconds();
        if (!_limiter.Allow(remote, now))
        {
            _log.Write("Warning", "http_request", new Dictionary<string, object?>
            {
                ["result"] = "rate_limited",
                ["path"] = context.Request.Path.Value ?? "",
                ["status"] = 429,
            });
            context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
            context.Response.Headers.RetryAfter = "60";
            await WriteJson(context, """{"error":"rate_limited"}""");
            return;
        }

        var path = context.Request.Path.Value ?? "";
        if (!path.Equals(_path, StringComparison.Ordinal))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            await WriteJson(context, """{"error":"not_found"}""");
            return;
        }

        var decision = BearerCheck.Decide(_token, context.Request.Headers.Authorization.ToString());
        if (decision != BearerDecision.Accepted)
        {
            _log.Write("Information", "http_auth", new Dictionary<string, object?>
            {
                ["result"] = decision switch
                {
                    BearerDecision.NotConfigured => "token_unset",
                    BearerDecision.Missing => "missing",
                    _ => "rejected",
                },
                ["path"] = path,
                ["status"] = 401,
            });
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            context.Response.Headers.WWWAuthenticate = "Bearer realm=\"ask-sources\"";
            await WriteJson(context, """{"error":"unauthorized"}""");
            return;
        }

        _log.Write("Information", "http_auth", new Dictionary<string, object?>
        {
            ["result"] = "accepted",
            ["path"] = path,
        });
        await _next(context);
    }

    static async Task WriteJson(HttpContext context, string json)
    {
        context.Response.ContentType = "application/json";
        await context.Response.Body.WriteAsync(Encoding.UTF8.GetBytes(json));
    }
}
