using System.Net;

namespace AskSources.Mcp;

public sealed class HttpListenOptions
{
    public const string TokenVariable = "ASK_SOURCES_MCP_TOKEN";
    public const string BindVariable = "ASK_SOURCES_MCP_BIND";
    public const string PortVariable = "ASK_SOURCES_MCP_PORT";
    public const string RateVariable = "ASK_SOURCES_MCP_RATE_PER_MINUTE";
    public const int DefaultPort = 8741;
    public const int DefaultRatePerMinute = 60;
    public const string DefaultBind = "127.0.0.1";
    public const string McpPath = "/mcp";
    public const string HealthPath = "/health";

    public required string? Token { get; init; }
    public required string BindAddress { get; init; }
    public required int Port { get; init; }
    public required int RatePerMinute { get; init; }

    public static HttpListenOptions FromEnvironment()
    {
        var bind = Environment.GetEnvironmentVariable(BindVariable);
        if (string.IsNullOrWhiteSpace(bind))
            bind = DefaultBind;
        bind = bind.Trim();
        if (!IPAddress.TryParse(bind, out _))
            throw new InvalidOperationException($"{BindVariable} must be an IP address. The default is {DefaultBind}.");

        var port = DefaultPort;
        var portText = Environment.GetEnvironmentVariable(PortVariable);
        if (!string.IsNullOrWhiteSpace(portText) && (!int.TryParse(portText.Trim(), out port) || port is < 1 or > 65535))
            throw new InvalidOperationException($"{PortVariable} is not a valid port.");

        var rate = DefaultRatePerMinute;
        var rateText = Environment.GetEnvironmentVariable(RateVariable);
        if (!string.IsNullOrWhiteSpace(rateText))
        {
            if (!int.TryParse(rateText.Trim(), out rate))
                rate = DefaultRatePerMinute;
            rate = Math.Clamp(rate, 1, 600);
        }

        return new HttpListenOptions
        {
            Token = Environment.GetEnvironmentVariable(TokenVariable),
            BindAddress = bind,
            Port = port,
            RatePerMinute = rate,
        };
    }
}
