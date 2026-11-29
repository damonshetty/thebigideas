using System.Diagnostics;
using System.Diagnostics.Metrics;
using System.Net;
using Microsoft.Extensions.DependencyInjection;
using OpenTelemetry.Exporter;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using SourceChecker;

namespace FreshnessMonitor;

/// <summary>
/// Local timeline for one freshness check. Off unless a local collector address is set.
/// Span tags are counts and a host name. They do not hold a fact, a page, or a database address.
/// Same host rule as the Ask the sources telemetry: a public host, an Azure host, or a URL with a username is ignored.
/// </summary>
public static class FreshnessTelemetry
{
    public const string ServiceName = "thebigideas-freshness-monitor";
    public const string ServiceVersion = "0.1.0";

    public static readonly ActivitySource Source = new(ServiceName);
    public static readonly Meter Meter = new(ServiceName, ServiceVersion);

    static readonly Counter<long> Facts = Meter.CreateCounter<long>(
        "freshness.facts",
        unit: "{fact}",
        description: "Facts checked, by result. This is a count, not a bill.");

    public static void Record(SourceCheckReport report)
    {
        foreach (var pair in report.Counts)
        {
            var tags = new TagList { { "freshness.status", pair.Key } };
            Facts.Add(pair.Value, tags);
        }
    }

    public static bool ExportEnabled(IReadOnlyDictionary<string, string?> env)
    {
        if (IsOn(Value(env, "OTEL_SDK_DISABLED"))) return false;
        if (IsOff(Value(env, "FRESHNESS_OTEL"))) return false;
        return TryLocalEndpoint(env, out _);
    }

    public static bool TryLocalEndpoint(IReadOnlyDictionary<string, string?> env, out Uri endpoint)
    {
        endpoint = null!;
        var text = Value(env, "OTEL_EXPORTER_OTLP_ENDPOINT");
        if (text is null) return false;
        if (!Uri.TryCreate(text, UriKind.Absolute, out var uri)) return false;
        if (uri.Scheme != "http" && uri.Scheme != "https") return false;
        if (!string.IsNullOrEmpty(uri.UserInfo)) return false;
        if (!IsLocalOtlpHost(uri.Host)) return false;
        endpoint = BaseEndpoint(uri);
        return true;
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

    public static IServiceCollection AddFreshnessTelemetry(this IServiceCollection services, IReadOnlyDictionary<string, string?> env)
    {
        if (!TryLocalEndpoint(env, out var endpoint) || !ExportEnabled(env)) return services;
        services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService(
                serviceName: ServiceName,
                serviceNamespace: "thebigideas",
                serviceVersion: ServiceVersion,
                autoGenerateServiceInstanceId: false))
            .WithTracing(tracing => tracing
                .AddSource(ServiceName)
                .SetSampler(new AlwaysOnSampler())
                .AddOtlpExporter(options => Configure(options, endpoint)))
            .WithMetrics(metrics => metrics
                .AddMeter(ServiceName)
                .AddOtlpExporter(options => Configure(options, endpoint)));
        return services;
    }

    static void Configure(OtlpExporterOptions options, Uri endpoint)
    {
        options.Endpoint = endpoint;
        options.Protocol = OtlpExportProtocol.HttpProtobuf;
    }

    static Uri BaseEndpoint(Uri uri)
    {
        var builder = new UriBuilder(uri);
        var path = builder.Path.TrimEnd('/');
        if (path.EndsWith("/v1/traces", StringComparison.OrdinalIgnoreCase)
            || path.EndsWith("/v1/metrics", StringComparison.OrdinalIgnoreCase)
            || path.EndsWith("/v1/logs", StringComparison.OrdinalIgnoreCase))
            path = path[..path.LastIndexOf("/v1/", StringComparison.OrdinalIgnoreCase)];
        builder.Path = string.IsNullOrEmpty(path) ? "/" : path;
        builder.Query = "";
        builder.Fragment = "";
        builder.UserName = "";
        builder.Password = "";
        return builder.Uri;
    }

    static string? Value(IReadOnlyDictionary<string, string?> env, string key)
    {
        if (!env.TryGetValue(key, out var value)) return null;
        var trimmed = value?.Trim();
        return string.IsNullOrEmpty(trimmed) ? null : trimmed;
    }

    static bool IsOn(string? value) =>
        value is not null && (value.Equals("true", StringComparison.OrdinalIgnoreCase) || value == "1");

    static bool IsOff(string? value) =>
        value is not null && (value.Equals("false", StringComparison.OrdinalIgnoreCase) || value is "0" or "off");
}

public sealed class TracingPageFetcher : IPageFetcher
{
    readonly IPageFetcher _inner;

    public TracingPageFetcher(IPageFetcher inner) => _inner = inner;

    public async Task<PageSnapshot> FetchAsync(Uri url, CancellationToken cancellationToken)
    {
        using var activity = FreshnessTelemetry.Source.StartActivity("freshness.fetch");
        activity?.SetTag("freshness.host", url.Host);
        var page = await _inner.FetchAsync(url, cancellationToken).ConfigureAwait(false);
        activity?.SetTag("freshness.outcome", page.Outcome.ToString());
        return page;
    }
}
