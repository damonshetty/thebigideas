using System.Reflection;
using System.Text.Json;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using SourceChecker;

namespace FreshnessMonitor.Tests;

public class FunctionTests
{
    [Fact]
    public async Task The_timer_calls_the_checker_with_the_weekly_defaults()
    {
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>());
        var runner = new RecordingRunner();
        var function = new FreshnessTimerFunction(runner, settings, HostLog.None<FreshnessTimerFunction>());

        await function.Run(new TimerInfo(), CancellationToken.None);

        Assert.Equal(1, runner.Calls);
        Assert.Same(settings, runner.Seen);
        Assert.False(settings.IncludeExamples);
        Assert.False(settings.AllowRemote);
        Assert.Equal(TimeSpan.FromSeconds(5), settings.PerHostInterval);
        Assert.Equal(2, settings.GlobalConcurrency);
        Assert.Equal(TimeSpan.FromSeconds(15), settings.Timeout);
        Assert.Equal(2, settings.MaxRetries);
        Assert.Equal(FreshnessSettings.ProductUserAgent, settings.UserAgent);
        Assert.Equal(FreshnessSettings.DefaultSchedule, settings.Schedule);
    }

    [Fact]
    public void The_timer_binding_reads_the_schedule_from_config()
    {
        var method = typeof(FreshnessTimerFunction).GetMethod(nameof(FreshnessTimerFunction.Run));
        var trigger = method!.GetParameters()[0].GetCustomAttribute<TimerTriggerAttribute>();
        Assert.NotNull(trigger);
        Assert.Equal("%FreshnessSchedule%", trigger.Schedule);
    }

    [Fact]
    public async Task The_timer_run_skips_examples_paces_itself_and_writes_the_checker_report()
    {
        var facts = new RecordingFacts
        {
            Rows =
            {
                Samples.Fact(1, "https://nobel.test/page"),
                Samples.Fact(2, "https://staff.test/hidden"),
                Samples.Fact(9, "https://example.test/skip", example: true),
            },
        };
        var handler = new ScriptedHandler((request, _) =>
        {
            if (request.RequestUri!.Host == "staff.test")
                return Samples.Text(System.Net.HttpStatusCode.OK, "User-agent: *\nDisallow: /\n", request);
            if (request.RequestUri.AbsolutePath == "/robots.txt")
                return Samples.Text(System.Net.HttpStatusCode.NotFound, "", request);
            return Samples.Text(System.Net.HttpStatusCode.OK, Samples.Page(Samples.Sentence), request);
        });
        var clock = new ManualClock();
        var store = new MemoryReportStore();
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>());
        var runner = new FreshnessRunner(new FreshnessDependencies
        {
            Facts = facts,
            Handler = handler,
            Clock = clock,
            Store = store,
        });
        var function = new FreshnessTimerFunction(runner, settings, HostLog.None<FreshnessTimerFunction>());

        var result = await function.ExecuteAsync(CancellationToken.None);

        Assert.NotNull(facts.Query);
        Assert.False(facts.Query.IncludeExamples);
        Assert.Equal(2, result.Report.Findings.Count);
        Assert.DoesNotContain(result.Report.Findings, finding => finding.FactId == 9);
        Assert.Equal("supported", result.Report.Findings.Single(finding => finding.FactId == 1).Status);
        Assert.Equal("needs_a_look", result.Report.Findings.Single(finding => finding.FactId == 2).Status);
        Assert.Contains("robots_denied", result.Report.Findings.Single(finding => finding.FactId == 2).Reasons);
        Assert.Contains(TimeSpan.FromSeconds(5), clock.Delays);
        Assert.All(handler.UserAgents, agent => Assert.Equal(FreshnessSettings.ProductUserAgent, agent));
        Assert.DoesNotContain(handler.Uris, uri => uri.Host == "staff.test" && uri.AbsolutePath != "/robots.txt");
        Assert.DoesNotContain(handler.Uris, uri => uri.Host == "example.test");
        AssertStoredReport(store, result);
        Assert.Contains("https://staff.test/hidden skipped by robots.txt", result.Summary, StringComparison.Ordinal);
    }

    [Fact]
    public void The_http_check_requires_a_function_key_and_only_accepts_post()
    {
        var method = typeof(FreshnessHttpFunction).GetMethod(nameof(FreshnessHttpFunction.Run));
        var trigger = method!.GetParameters()[0].GetCustomAttribute<HttpTriggerAttribute>();
        Assert.NotNull(trigger);
        Assert.Equal(AuthorizationLevel.Function, trigger.AuthLevel);
        Assert.Equal("freshness/check", trigger.Route);
        Assert.NotNull(trigger.Methods);
        Assert.Contains("post", trigger.Methods);
    }

    [Fact]
    public async Task The_http_check_runs_once_on_this_computer_and_refuses_azure()
    {
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>());
        var runner = new RecordingRunner();

        var local = await FreshnessHttp.Execute(settings, new Dictionary<string, string?>(), null, runner, CancellationToken.None);
        Assert.Equal(200, local.StatusCode);
        Assert.Equal(1, runner.Calls);
        Assert.False(runner.Seen!.IncludeExamples);

        var narrowed = await FreshnessHttp.Execute(
            settings,
            new Dictionary<string, string?> { ["AZURE_FUNCTIONS_ENVIRONMENT"] = "Development" },
            """{"includeExamples":true,"idea":"penicillin","limit":2}""",
            runner,
            CancellationToken.None);
        Assert.Equal(200, narrowed.StatusCode);
        Assert.Equal(2, runner.Calls);
        Assert.False(runner.Seen.IncludeExamples);
        Assert.Equal("penicillin", runner.Seen.IdeaSlug);
        Assert.Equal(2, runner.Seen.Limit);

        foreach (var env in new Dictionary<string, string?>[]
        {
            new() { ["WEBSITE_INSTANCE_ID"] = "instance" },
            new() { ["WEBSITE_SITE_NAME"] = "thebigideas" },
            new() { ["AZURE_FUNCTIONS_ENVIRONMENT"] = "Production" },
        })
        {
            var before = runner.Calls;
            var refused = await FreshnessHttp.Execute(settings, env, null, runner, CancellationToken.None);
            Assert.Equal(403, refused.StatusCode);
            Assert.Equal(FreshnessHttp.AzureRefusal, refused.Body);
            Assert.Equal(before, runner.Calls);
        }
    }

    [Fact]
    public async Task A_bad_http_body_does_not_run_the_check()
    {
        var runner = new RecordingRunner();
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>());
        var result = await FreshnessHttp.Execute(settings, new Dictionary<string, string?>(), "{", runner, CancellationToken.None);
        Assert.Equal(400, result.StatusCode);
        Assert.Equal(0, runner.Calls);
    }

    [Fact]
    public void Remote_is_allowed_only_when_the_flag_is_exactly_true()
    {
        var wrongCase = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["SOURCE_CHECKER_ALLOW_REMOTE"] = "TRUE",
            ["FRESHNESS_INCLUDE_EXAMPLES"] = "TRUE",
        });
        Assert.False(wrongCase.AllowRemote);
        Assert.False(wrongCase.IncludeExamples);

        var enabled = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["SOURCE_CHECKER_ALLOW_REMOTE"] = "true",
            ["FRESHNESS_INCLUDE_EXAMPLES"] = "true",
        });
        Assert.True(enabled.AllowRemote);
        Assert.True(enabled.IncludeExamples);

        Assert.Throws<InvalidOperationException>(() => FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["FRESHNESS_USER_AGENT"] = "Mozilla/5.0",
        }));
    }

    [Fact]
    public void The_example_settings_file_is_local_and_has_no_secret()
    {
        var root = RepoPaths.Root();
        var path = Path.Combine(root, "tools", "freshness-monitor", "src", "FreshnessMonitor", "local.settings.example.json");
        var text = File.ReadAllText(path);
        Assert.DoesNotContain("AccountKey=", text, StringComparison.Ordinal);
        Assert.DoesNotContain("Password=", text, StringComparison.OrdinalIgnoreCase);
        using var doc = JsonDocument.Parse(text);
        var env = new Dictionary<string, string?>(StringComparer.Ordinal);
        foreach (var property in doc.RootElement.GetProperty("Values").EnumerateObject())
            env[property.Name] = property.Value.GetString();

        var settings = FreshnessSettings.FromEnvironment(env);
        Assert.False(settings.AllowRemote);
        Assert.False(settings.IncludeExamples);
        Assert.Equal(FreshnessSettings.ProductUserAgent, settings.UserAgent);
        Assert.Equal("0 0 6 * * 1", settings.Schedule);
        Assert.Equal(TimeSpan.FromSeconds(5), settings.PerHostInterval);
        Assert.Equal("blob", settings.Storage);
        Assert.Equal("freshness-reports", settings.BlobContainer);
        Assert.Contains("127.0.0.1", settings.DatabaseUrl, StringComparison.Ordinal);
        Assert.Contains("5544", settings.DatabaseUrl, StringComparison.Ordinal);
        Assert.False(FreshnessTelemetry.ExportEnabled(env));

        var gitignore = File.ReadAllText(Path.Combine(root, "tools", "freshness-monitor", ".gitignore"));
        Assert.Contains("local.settings.json", gitignore, StringComparison.Ordinal);
        var rootIgnore = File.ReadAllText(Path.Combine(root, ".gitignore"));
        Assert.Contains("local.settings.json", rootIgnore, StringComparison.Ordinal);
    }

    internal static void AssertStoredReport(MemoryReportStore store, FreshnessRunResult result)
    {
        var stored = Assert.Single(store.Reports);
        Assert.Equal(ReportWriter.RenderMarkdown(result.Report), stored.Markdown);
        Assert.Equal(JsonSerializer.Serialize(result.Report, JsonOptions.Write) + "\n", stored.Json);
        Assert.Equal(result.Summary, stored.Summary);
        Assert.Contains("Nothing in the database was changed", stored.Markdown, StringComparison.Ordinal);
        Assert.Contains("PROPOSED fix (not applied)", stored.Markdown, StringComparison.Ordinal);
        Assert.False(result.Report.DatabaseChanged);
        Assert.Equal(0, result.Report.DatabaseWrites);
        Assert.All(result.Report.Findings, finding => Assert.False(finding.ProposedFix!.Applied));
        var roundTrip = JsonSerializer.Deserialize<SourceCheckReport>(stored.Json, JsonOptions.Read);
        Assert.NotNull(roundTrip);
        Assert.Equal(0, roundTrip.DatabaseWrites);
        Assert.False(roundTrip.DatabaseChanged);
    }
}
