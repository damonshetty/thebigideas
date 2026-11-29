using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Server.Kestrel.Core;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ModelContextProtocol.AspNetCore;

namespace AskSources.Mcp;

public static class HttpTransportHost
{
    public static async Task<int> RunAsync()
    {
        HttpListenOptions options;
        try
        {
            options = HttpListenOptions.FromEnvironment();
        }
        catch (InvalidOperationException ex)
        {
            EventLog.Current.Write("Error", "http_start_refused", new Dictionary<string, object?>
            {
                ["reason"] = "bad_config",
                ["detail"] = ex.Message,
            });
            return 2;
        }

        var log = new StderrEventLog(options.Token);
        EventLog.Current = log;
        if (!BearerCheck.IsConfigured(options.Token))
        {
            log.Write("Error", "http_start_refused", new Dictionary<string, object?>
            {
                ["reason"] = "token_unset",
            });
            return 2;
        }

        // The image sets ASPNETCORE_URLS to port 8080. Drop that so we bind only the address below.
        Environment.SetEnvironmentVariable("ASPNETCORE_URLS", null);
        Environment.SetEnvironmentVariable("ASPNETCORE_HTTP_PORTS", null);
        Environment.SetEnvironmentVariable("DOTNET_URLS", null);

        var app = Build(options, log, TimeProvider.System);
        log.Write("Information", "http_listen", new Dictionary<string, object?>
        {
            ["bind"] = options.BindAddress,
            ["port"] = options.Port,
            ["ratePerMinute"] = options.RatePerMinute,
            ["configured"] = true,
        });
        await app.RunAsync();
        return 0;
    }

    public static WebApplication Build(HttpListenOptions options, IEventLog log, TimeProvider clock)
    {
        Environment.SetEnvironmentVariable("ASPNETCORE_URLS", null);
        Environment.SetEnvironmentVariable("ASPNETCORE_HTTP_PORTS", null);
        Environment.SetEnvironmentVariable("DOTNET_URLS", null);

        if (!BearerCheck.IsConfigured(options.Token))
            throw new InvalidOperationException($"{HttpListenOptions.TokenVariable} is not set. HTTP is refused.");

        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseUrls($"http://{options.BindAddress}:{options.Port}");
        builder.WebHost.ConfigureKestrel(kestrel =>
        {
            kestrel.AddServerHeader = false;
            kestrel.Limits.MaxRequestBodySize = 256 * 1024;
            kestrel.Limits.MaxRequestHeadersTotalSize = 16 * 1024;
        });
        builder.Logging.ClearProviders();
        builder.Logging.AddProvider(new RedactingLoggerProvider(options.Token));
        builder.Logging.SetMinimumLevel(LogLevel.Information);
        builder.Services.AddSingleton(options);
        builder.Services.AddSingleton(clock);
        builder.Services.AddSingleton(log);
        builder.Services.AddSingleton(new RequestRateLimiter(options.RatePerMinute));
        // DNS rebinding: a browser page must not reach this port under some other host name.
        builder.Services.AddHostFiltering(filter =>
        {
            filter.AllowedHosts = ["localhost", "127.0.0.1"];
        });
        builder.Services
            .AddAskSources()
            .WithHttpTransport(http =>
            {
                http.Stateless = true;
            });
        builder.Services.AddAskSourcesTelemetry();

        var app = builder.Build();
        app.UseHostFiltering();
        // Before the token gate, and before the rate limit, so a local health probe cannot lock the tool out.
        app.Use(async (context, next) =>
        {
            if (HttpMethods.IsGet(context.Request.Method)
                && (context.Request.Path.Value ?? "").Equals(HttpListenOptions.HealthPath, StringComparison.Ordinal))
            {
                context.Response.StatusCode = StatusCodes.Status200OK;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsync("""{"status":"ok"}""");
                return;
            }
            await next(context);
        });
        app.UseMiddleware<HttpGuardMiddleware>();
        app.MapMcp(HttpListenOptions.McpPath);
        return app;
    }
}
