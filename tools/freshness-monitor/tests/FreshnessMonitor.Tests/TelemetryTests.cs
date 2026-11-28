using System.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using SourceChecker;

namespace FreshnessMonitor.Tests;

public class TelemetryTests
{
    [Fact]
    public void Export_stays_off_unless_a_local_collector_is_set()
    {
        Assert.False(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>()));
        Assert.False(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "",
        }));
        Assert.True(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "http://127.0.0.1:18890",
        }));
        Assert.True(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "http://10.1.2.3:18890",
        }));
        Assert.True(FreshnessTelemetry.IsLocalOtlpHost("aspire"));
        Assert.False(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "http://127.0.0.1:18890",
            ["OTEL_SDK_DISABLED"] = "true",
        }));
        Assert.False(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "http://127.0.0.1:18890",
            ["FRESHNESS_OTEL"] = "false",
        }));
        Assert.False(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "http://user:pass@127.0.0.1:18890",
        }));
        Assert.False(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "https://eastus-8.in.applicationinsights.azure.com/v1/traces",
        }));
        Assert.False(FreshnessTelemetry.ExportEnabled(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "http://8.8.8.8:4318",
        }));
    }

    [Fact]
    public void The_exporter_is_registered_only_for_a_local_collector()
    {
        var off = new ServiceCollection();
        off.AddFreshnessTelemetry(new Dictionary<string, string?>());
        Assert.DoesNotContain(off, HasOpenTelemetry);

        var azure = new ServiceCollection();
        azure.AddFreshnessTelemetry(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "https://monitor.azure.com",
        });
        Assert.DoesNotContain(azure, HasOpenTelemetry);

        var on = new ServiceCollection();
        on.AddFreshnessTelemetry(new Dictionary<string, string?>
        {
            ["OTEL_EXPORTER_OTLP_ENDPOINT"] = "http://127.0.0.1:18890",
        });
        Assert.Contains(on, HasOpenTelemetry);
    }

    [Fact]
    public async Task Spans_record_counts_and_not_the_fact()
    {
        var captured = new List<Activity>();
        var sink = new AsyncLocal<List<Activity>?> { Value = captured };
        using var listener = new ActivityListener
        {
            ShouldListenTo = source => source.Name == FreshnessTelemetry.ServiceName,
            Sample = (ref ActivityCreationOptions<ActivityContext> _) =>
                sink.Value is null ? ActivitySamplingResult.None : ActivitySamplingResult.AllDataAndRecorded,
            SampleUsingParentId = (ref ActivityCreationOptions<string> _) =>
                sink.Value is null ? ActivitySamplingResult.None : ActivitySamplingResult.AllDataAndRecorded,
            ActivityStopped = activity => sink.Value?.Add(activity),
        };
        ActivitySource.AddActivityListener(listener);

        var handler = new ScriptedHandler((request, _) =>
            request.RequestUri!.AbsolutePath == "/robots.txt"
                ? Samples.Text(System.Net.HttpStatusCode.NotFound, "", request)
                : Samples.Text(System.Net.HttpStatusCode.OK, Samples.Page(Samples.Sentence), request));
        var runner = new FreshnessRunner(new FreshnessDependencies
        {
            Facts = new RecordingFacts { Rows = { Samples.Fact(1, "https://span.test/page") } },
            Handler = handler,
            Clock = new ManualClock(),
            Store = new MemoryReportStore(),
        });
        var result = await runner.RunAsync(FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
        }), CancellationToken.None);
        sink.Value = null;

        Assert.Contains(captured, activity => activity.OperationName == "freshness.check");
        Assert.Contains(captured, activity => activity.OperationName == "freshness.fetch");
        Assert.Contains(captured, activity => activity.TagObjects.Any(tag => tag.Key == "freshness.database_writes" && Equals(tag.Value, 0)));
        Assert.Contains(captured, activity => activity.TagObjects.Any(tag => tag.Key == "freshness.database_changed" && Equals(tag.Value, false)));
        foreach (var activity in captured)
        {
            Assert.DoesNotContain(Samples.Sentence, activity.DisplayName, StringComparison.Ordinal);
            foreach (var tag in activity.TagObjects)
            {
                var value = tag.Value?.ToString() ?? "";
                Assert.DoesNotContain(Samples.Sentence, tag.Key, StringComparison.Ordinal);
                Assert.DoesNotContain(Samples.Sentence, value, StringComparison.Ordinal);
                Assert.DoesNotContain("postgresql://", value, StringComparison.OrdinalIgnoreCase);
                if (value.Length > 128)
                    Assert.Fail($"Span tag {tag.Key} is free text ({value.Length} characters).");
            }
        }
        Assert.Equal("supported", result.Report.Findings.Single().Status);
    }

    static bool HasOpenTelemetry(ServiceDescriptor descriptor)
    {
        var names = new[]
        {
            descriptor.ServiceType?.FullName,
            descriptor.ImplementationType?.FullName,
            descriptor.ImplementationInstance?.GetType().FullName,
        };
        return names.Any(name => name?.Contains("OpenTelemetry", StringComparison.Ordinal) == true);
    }
}
