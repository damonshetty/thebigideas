using System.Diagnostics;
using System.Diagnostics.Metrics;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.DependencyInjection;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace AskSources.Mcp;

/// <summary>
/// Local OpenTelemetry for the MCP tools. Off unless a local collector address is set.
/// Span tags hold a length and a SHA-256 of the tool input. They do not hold the question.
/// Same host rule as isLocalOtlpHost in app/src/lib/askSources/otel.mjs.
/// cost.label is MOCK because this server forces the offline path. That is not a bill.
/// </summary>
public static class Telemetry
{
    public const string ServiceName = "ask-sources-mcp";

    public static readonly ActivitySource ActivitySource = new(ServiceName);
    public static readonly Meter Meter = new(ServiceName, McpSetup.ServerVersion);

    static readonly Histogram<double> Latency = Meter.CreateHistogram<double>(
        "ask.mcp.latency",
        unit: "ms",
        description: "How long one MCP tool took, in milliseconds.");

    static readonly Counter<long> Calls = Meter.CreateCounter<long>(
        "ask.mcp.calls",
        unit: "{call}",
        description: "MCP tool calls. Refusal rate is ask.mcp.refusals divided by ask.mcp.calls.");

    static readonly Counter<long> Refusals = Meter.CreateCounter<long>(
        "ask.mcp.refusals",
        unit: "{refusal}",
        description: "MCP tool results that refused or failed closed. Divide by ask.mcp.calls for the refusal rate.");

    public readonly record struct ToolPrivacy(int Length, string Sha256);

    public static ToolPrivacy Privacy(string? text)
    {
        var value = text ?? "";
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value))).ToLowerInvariant();
        return new ToolPrivacy(value.Length, hash);
    }

    public static bool IsRefusal(string outcome) =>
        outcome is not ("answered" or "found" or "search" or "ok");

    public static void RecordTool(string tool, string outcome, double elapsedMs)
    {
        var tags = new TagList
        {
            { "mcp.tool.name", tool },
            { "mcp.outcome", outcome },
            { "cost.label", "MOCK" },
        };
        Latency.Record(elapsedMs, tags);
        Calls.Add(1, tags);
        if (IsRefusal(outcome)) Refusals.Add(1, tags);
    }

    /// <summary>
    /// True only when a local collector address is set and tracing has not been switched off.
    /// A public host, an Azure host, or a URL with a username is not accepted. No key is read.
    /// </summary>
    public static bool ExportEnabled()
    {
        if (IsOn(Environment.GetEnvironmentVariable("OTEL_SDK_DISABLED"))) return false;
        if (IsOff(Environment.GetEnvironmentVariable("ASK_SOURCES_OTEL"))) return false;
        var endpoint = Environment.GetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT");
        if (string.IsNullOrWhiteSpace(endpoint))
            endpoint = Environment.GetEnvironmentVariable("ASK_SOURCES_OTLP_ENDPOINT");
        if (string.IsNullOrWhiteSpace(endpoint)) return false;
        if (!Uri.TryCreate(endpoint.Trim(), UriKind.Absolute, out var uri)) return false;
        if (uri.Scheme != "http" && uri.Scheme != "https") return false;
        if (!string.IsNullOrEmpty(uri.UserInfo)) return false;
        return IsLocalOtlpHost(uri.Host);
    }

    public static bool IsLocalOtlpHost(string? hostname)
    {
        var host = (hostname ?? "").Trim().Trim('[', ']').ToLowerInvariant();
        if (host.Length == 0) return false;
        if (host.Contains("azure", StringComparison.Ordinal)
            || host.Contains("applicationinsights", StringComparison.Ordinal)
            || host.Contains("visualstudio", StringComparison.Ordinal)
            || host.Contains("monitor.microsoft", StringComparison.Ordinal))
            return false;
        if (host is "localhost" or "127.0.0.1" or "::1" or "host.docker.internal") return true;
        if (IPAddress.TryParse(host, out var ip))
        {
            if (IPAddress.IsLoopback(ip)) return true;
            var bytes = ip.GetAddressBytes();
            if (bytes.Length == 4)
            {
                if (bytes[0] == 10) return true;
                if (bytes[0] == 192 && bytes[1] == 168) return true;
                if (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) return true;
            }
            return false;
        }
        if (host.Contains('.')) return false;
        if (host.Length > 63) return false;
        if (!char.IsAsciiLetterOrDigit(host[0]) || !char.IsAsciiLetterOrDigit(host[^1])) return false;
        foreach (var ch in host)
        {
            if (!char.IsAsciiLetterOrDigit(ch) && ch != '-') return false;
        }
        return true;
    }

    /// <summary>
    /// Points the Node child at the current tool span. The header is ids only.
    /// The question is not written into the environment by this method.
    /// </summary>
    public static void ApplyChildTrace(ProcessStartInfo psi)
    {
        psi.Environment["ASK_SOURCES_SURFACE"] = "mcp";
        var activity = Activity.Current;
        if (activity?.Id is not { Length: > 0 } parent) return;
        psi.Environment["TRACEPARENT"] = parent;
        if (string.IsNullOrEmpty(activity.TraceStateString)) psi.Environment.Remove("TRACESTATE");
        else psi.Environment["TRACESTATE"] = activity.TraceStateString;
    }

    public static void AddAskSourcesTelemetry(this IServiceCollection services)
    {
        if (!ExportEnabled()) return;
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("OTEL_EXPORTER_OTLP_PROTOCOL")))
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_PROTOCOL", "http/protobuf");
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("OTEL_BSP_SCHEDULE_DELAY")))
            Environment.SetEnvironmentVariable("OTEL_BSP_SCHEDULE_DELAY", "500");
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("OTEL_METRIC_EXPORT_INTERVAL")))
            Environment.SetEnvironmentVariable("OTEL_METRIC_EXPORT_INTERVAL", "1000");

        services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService(
                serviceName: ServiceName,
                serviceNamespace: "thebigideas",
                serviceVersion: McpSetup.ServerVersion,
                autoGenerateServiceInstanceId: false))
            .WithTracing(tracing => tracing
                .AddSource(ServiceName)
                // Record the tool span even when the incoming HTTP activity was not sampled.
                // Otherwise the Node child is told to drop the timeline and the tool step never appears.
                .SetSampler(new AlwaysOnSampler())
                .AddOtlpExporter())
            .WithMetrics(metrics => metrics
                .AddMeter(ServiceName)
                .AddOtlpExporter());
    }

    static bool IsOn(string? value)
    {
        var text = (value ?? "").Trim();
        return text.Equals("true", StringComparison.OrdinalIgnoreCase) || text == "1";
    }

    static bool IsOff(string? value)
    {
        var text = (value ?? "").Trim();
        return text.Equals("false", StringComparison.OrdinalIgnoreCase)
            || text == "0"
            || text.Equals("off", StringComparison.OrdinalIgnoreCase);
    }
}
