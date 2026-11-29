using System.Diagnostics;
using System.Diagnostics.Metrics;
using System.Security.Cryptography;
using System.Text;

namespace AskSources.Mcp.Tests;

public class TelemetryTests
{
    const string Question = "What is the weather in otel-privacy-9f3a?";

    [Fact]
    public void Export_is_off_unless_a_local_collector_is_configured()
    {
        var previousEndpoint = Environment.GetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT");
        var previousAlt = Environment.GetEnvironmentVariable("ASK_SOURCES_OTLP_ENDPOINT");
        var previousDisabled = Environment.GetEnvironmentVariable("OTEL_SDK_DISABLED");
        var previousFlag = Environment.GetEnvironmentVariable("ASK_SOURCES_OTEL");
        try
        {
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", null);
            Environment.SetEnvironmentVariable("ASK_SOURCES_OTLP_ENDPOINT", null);
            Environment.SetEnvironmentVariable("OTEL_SDK_DISABLED", null);
            Environment.SetEnvironmentVariable("ASK_SOURCES_OTEL", null);
            Assert.False(Telemetry.ExportEnabled());

            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:18890");
            Environment.SetEnvironmentVariable("OTEL_SDK_DISABLED", "true");
            Assert.False(Telemetry.ExportEnabled());

            Environment.SetEnvironmentVariable("OTEL_SDK_DISABLED", null);
            Environment.SetEnvironmentVariable("ASK_SOURCES_OTEL", "false");
            Assert.False(Telemetry.ExportEnabled());

            Environment.SetEnvironmentVariable("ASK_SOURCES_OTEL", null);
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "https://example.applicationinsights.azure.com/v1/traces");
            Assert.False(Telemetry.ExportEnabled());
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://user:secret@127.0.0.1:18890");
            Assert.False(Telemetry.ExportEnabled());
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://example.com:4318");
            Assert.False(Telemetry.ExportEnabled());
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://8.8.8.8:4318");
            Assert.False(Telemetry.ExportEnabled());

            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:18890");
            Assert.True(Telemetry.ExportEnabled());
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://localhost:18890");
            Assert.True(Telemetry.ExportEnabled());
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://aspire-dashboard:18890");
            Assert.True(Telemetry.ExportEnabled());
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://host.docker.internal:18890");
            Assert.True(Telemetry.ExportEnabled());
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", "http://10.1.2.3:18890");
            Assert.True(Telemetry.ExportEnabled());
        }
        finally
        {
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", previousEndpoint);
            Environment.SetEnvironmentVariable("ASK_SOURCES_OTLP_ENDPOINT", previousAlt);
            Environment.SetEnvironmentVariable("OTEL_SDK_DISABLED", previousDisabled);
            Environment.SetEnvironmentVariable("ASK_SOURCES_OTEL", previousFlag);
        }
    }

    [Fact]
    public void Disabled_tracing_does_not_block_the_tool()
    {
        var previousEndpoint = Environment.GetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT");
        var previousDisabled = Environment.GetEnvironmentVariable("OTEL_SDK_DISABLED");
        try
        {
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", null);
            Environment.SetEnvironmentVariable("OTEL_SDK_DISABLED", "true");
            Assert.False(Telemetry.ExportEnabled());
            var json = ToolRunner.Call("ask", () => """{"ok":true,"answered":false,"refusal":"off_topic"}""", Question);
            Assert.Contains("off_topic", json, StringComparison.Ordinal);
        }
        finally
        {
            Environment.SetEnvironmentVariable("OTEL_EXPORTER_OTLP_ENDPOINT", previousEndpoint);
            Environment.SetEnvironmentVariable("OTEL_SDK_DISABLED", previousDisabled);
        }
    }

    [Fact]
    public void Tool_span_names_the_tool_and_omits_the_question()
    {
        var stopped = new List<Activity>();
        using var listener = new ActivityListener
        {
            ShouldListenTo = source => source.Name == Telemetry.ServiceName,
            Sample = (ref ActivityCreationOptions<ActivityContext> _) => ActivitySamplingResult.AllDataAndRecorded,
            ActivityStopped = activity => stopped.Add(activity),
        };
        ActivitySource.AddActivityListener(listener);

        var json = ToolRunner.Call("ask", () => """{"ok":true,"answered":false,"refusal":"off_topic"}""", Question);
        Assert.Contains("off_topic", json, StringComparison.Ordinal);

        var span = Assert.Single(stopped, activity => activity.OperationName == "mcp.tool.ask");
        Assert.Equal("ask", span.GetTagItem("mcp.tool.name"));
        Assert.Equal("off_topic", span.GetTagItem("mcp.outcome"));
        Assert.Equal("MOCK", span.GetTagItem("cost.label"));
        Assert.Equal(Question.Length, span.GetTagItem("input.length"));
        Assert.Equal(Telemetry.Privacy(Question).Sha256, span.GetTagItem("input.sha256"));
        var tags = string.Join("\n", span.TagObjects.Select(tag => $"{tag.Key}={tag.Value}"));
        Assert.DoesNotContain(Question, tags, StringComparison.Ordinal);
        Assert.DoesNotContain("otel-privacy-9f3a", tags, StringComparison.Ordinal);
    }

    [Fact]
    public void Child_process_receives_traceparent_and_not_the_question()
    {
        using var listener = new ActivityListener
        {
            ShouldListenTo = source => source.Name == Telemetry.ServiceName,
            Sample = (ref ActivityCreationOptions<ActivityContext> _) => ActivitySamplingResult.AllDataAndRecorded,
            ActivityStopped = _ => { },
        };
        ActivitySource.AddActivityListener(listener);
        using var activity = Telemetry.ActivitySource.StartActivity("mcp.tool.ask");
        Assert.NotNull(activity);

        var psi = new ProcessStartInfo("node");
        Telemetry.ApplyChildTrace(psi);
        Assert.Equal("mcp", psi.Environment["ASK_SOURCES_SURFACE"]);
        Assert.Equal(activity.Id, psi.Environment["TRACEPARENT"]);
        Assert.DoesNotContain(Question, psi.Environment["TRACEPARENT"] ?? "", StringComparison.Ordinal);
        Assert.False(psi.Environment.ContainsKey("QUESTION"));
        Assert.False(psi.Environment.ContainsKey("ASK_SOURCES_QUESTION"));
    }

    [Fact]
    public void Metrics_record_latency_and_refusals_as_mock_without_a_collector()
    {
        long calls = 0;
        long refusals = 0;
        double latency = 0;
        var sawMock = false;
        using var listener = new MeterListener();
        listener.InstrumentPublished = (instrument, meterListener) =>
        {
            if (instrument.Meter.Name == Telemetry.ServiceName)
                meterListener.EnableMeasurementEvents(instrument);
        };
        listener.SetMeasurementEventCallback<long>((instrument, value, tags, _) =>
        {
            if (!HasTool(tags, "unit_probe")) return;
            if (instrument.Name == "ask.mcp.calls") calls += value;
            if (instrument.Name == "ask.mcp.refusals") refusals += value;
            if (HasCostLabel(tags, "MOCK")) sawMock = true;
        });
        listener.SetMeasurementEventCallback<double>((instrument, value, tags, _) =>
        {
            if (instrument.Name == "ask.mcp.latency" && HasTool(tags, "unit_probe"))
                latency += value;
        });
        listener.Start();

        Telemetry.RecordTool("unit_probe", "off_topic", 15);
        Assert.Equal(1, calls);
        Assert.Equal(1, refusals);
        Assert.Equal(15, latency);
        Assert.True(sawMock);

        calls = 0;
        refusals = 0;
        Telemetry.RecordTool("unit_probe", "answered", 4);
        Assert.Equal(1, calls);
        Assert.Equal(0, refusals);
    }

    [Fact]
    public void Ask_child_joins_the_mcp_span_and_does_not_store_the_question()
    {
        const string marker = "What is the weather in otel-child-9f3a?";
        var previous = Environment.GetEnvironmentVariable("ASK_SOURCES_TRACE_DIR");
        var dir = Directory.CreateTempSubdirectory("ask-otel-");
        using var listener = new ActivityListener
        {
            ShouldListenTo = source => source.Name == Telemetry.ServiceName,
            Sample = (ref ActivityCreationOptions<ActivityContext> _) => ActivitySamplingResult.AllDataAndRecorded,
            ActivityStopped = _ => { },
        };
        ActivitySource.AddActivityListener(listener);
        using var activity = Telemetry.ActivitySource.StartActivity("mcp.tool.ask");
        Assert.NotNull(activity);
        try
        {
            Environment.SetEnvironmentVariable("ASK_SOURCES_TRACE_DIR", dir.FullName);
            var json = EngineClient.Ask(marker, "penicillin");
            Assert.Contains("\"answered\":false", json, StringComparison.Ordinal);

            var file = Path.Combine(dir.FullName, "traces.jsonl");
            var text = File.ReadAllText(file);
            Assert.DoesNotContain(marker, text, StringComparison.Ordinal);
            Assert.DoesNotContain("otel-child-9f3a", text, StringComparison.Ordinal);
            Assert.DoesNotContain("ask.question.text", text, StringComparison.Ordinal);
            Assert.Contains(activity.TraceId.ToHexString(), text, StringComparison.Ordinal);
            Assert.Contains(activity.SpanId.ToHexString(), text, StringComparison.Ordinal);
            Assert.Contains("\"ask.surface\":\"mcp\"", text, StringComparison.Ordinal);
            Assert.Contains("ask.refusal", text, StringComparison.Ordinal);
            Assert.Contains("ask.faithfulness", text, StringComparison.Ordinal);
            Assert.Contains("\"ask.cost_label\":\"MOCK\"", text, StringComparison.Ordinal);

            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(marker))).ToLowerInvariant();
            Assert.Contains(hash, text, StringComparison.Ordinal);
        }
        finally
        {
            Environment.SetEnvironmentVariable("ASK_SOURCES_TRACE_DIR", previous);
            dir.Delete(true);
        }
    }

    static bool HasTool(ReadOnlySpan<KeyValuePair<string, object?>> tags, string tool)
    {
        foreach (var tag in tags)
        {
            if (tag.Key == "mcp.tool.name" && tag.Value as string == tool) return true;
        }
        return false;
    }

    static bool HasCostLabel(ReadOnlySpan<KeyValuePair<string, object?>> tags, string label)
    {
        foreach (var tag in tags)
        {
            if (tag.Key == "cost.label" && tag.Value as string == label) return true;
        }
        return false;
    }
}
