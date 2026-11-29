using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace AskSources.Mcp;

public static class StdioTransportHost
{
    public static async Task RunAsync(string[] args)
    {
        // stdout is the MCP stream. Logs stay on stderr.
        EventLog.Current = new StderrEventLog(secret: null);
        var builder = Host.CreateApplicationBuilder(args);
        builder.Logging.ClearProviders();
        builder.Logging.AddProvider(new RedactingLoggerProvider(secret: null));
        builder.Logging.SetMinimumLevel(LogLevel.Information);
        builder.Services.AddAskSources().WithStdioServerTransport();
        builder.Services.AddAskSourcesTelemetry();
        await builder.Build().RunAsync();
    }
}
