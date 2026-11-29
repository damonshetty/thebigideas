using System.Diagnostics;
using System.Text.Json;
using SourceChecker;

namespace FreshnessMonitor;

public interface IFreshnessRunner
{
    Task<FreshnessRunResult> RunAsync(FreshnessSettings settings, CancellationToken cancellationToken);
}

public sealed record FreshnessRunResult(SourceCheckReport Report, string Summary, string Stem);

public sealed class FreshnessDependencies
{
    public IFactSource? Facts { get; init; }
    public IPageFetcher? Pages { get; init; }
    public HttpMessageHandler? Handler { get; init; }
    public IReportStore? Store { get; init; }
    public IClock? Clock { get; init; }
    public IReadOnlyDictionary<string, string?>? Environment { get; init; }
    public string? RepoRoot { get; init; }
}

public sealed class FreshnessRunner : IFreshnessRunner
{
    readonly FreshnessDependencies _deps;

    public FreshnessRunner() : this(new FreshnessDependencies()) { }

    public FreshnessRunner(FreshnessDependencies dependencies) => _deps = dependencies;

    public async Task<FreshnessRunResult> RunAsync(FreshnessSettings settings, CancellationToken cancellationToken)
    {
        var env = _deps.Environment ?? new Dictionary<string, string?>(StringComparer.Ordinal);
        var clock = _deps.Clock ?? new SystemClock();
        var root = _deps.RepoRoot;
        var (judge, _, providerNote) = JudgeFactory.Select(env);

        IFactSource facts;
        if (_deps.Facts is not null)
        {
            facts = _deps.Facts;
        }
        else
        {
            root ??= RepoPaths.Root();
            var connection = FreshnessDatabase.ConnectionString(settings, env, root);
            facts = new PostgresFactSource(connection);
        }

        var store = _deps.Store ?? FreshnessStorage.Create(settings, root ?? TryRoot());
        await store.EnsureAsync(cancellationToken).ConfigureAwait(false);

        MonitorPageFetcher? owned = null;
        IPageFetcher pages;
        if (_deps.Pages is not null)
            pages = new TracingPageFetcher(_deps.Pages);
        else
        {
            owned = new MonitorPageFetcher(_deps.Handler ?? MonitorPageFetcher.CreateLiveSockets(), settings, clock);
            pages = new TracingPageFetcher(owned);
        }

        using var check = FreshnessTelemetry.Source.StartActivity("freshness.check");
        try
        {
            var pipeline = new SourceCheckPipeline(facts, pages, judge, "database", providerNote, clock);
            var report = await pipeline.RunAsync(new FactQuery
            {
                IncludeExamples = settings.IncludeExamples,
                IdeaSlug = settings.IdeaSlug,
                Limit = settings.Limit,
            }, cancellationToken).ConfigureAwait(false);

            var skipped = SummaryLog.SkippedUrls(report);
            var stem = "source-check-" + clock.UtcNow.ToString("yyyyMMdd-HHmmss");
            var summary = SummaryLog.Render(report, skipped, stem);
            var markdown = ReportWriter.RenderMarkdown(report);
            var json = JsonSerializer.Serialize(report, JsonOptions.Write) + "\n";
            await store.SaveAsync(new StoredReport(stem, markdown, json, summary), cancellationToken).ConfigureAwait(false);

            check?.SetTag("freshness.fact_count", report.Findings.Count);
            check?.SetTag("freshness.supported", Count(report, "supported"));
            check?.SetTag("freshness.needs_a_look", Count(report, "needs_a_look"));
            check?.SetTag("freshness.not_supported", Count(report, "not_supported"));
            check?.SetTag("freshness.source_dead", Count(report, "source_dead"));
            check?.SetTag("freshness.robots_skipped", skipped.Count);
            check?.SetTag("freshness.database_writes", report.DatabaseWrites);
            check?.SetTag("freshness.database_changed", report.DatabaseChanged);
            FreshnessTelemetry.Record(report);
            return new FreshnessRunResult(report, summary, stem);
        }
        catch
        {
            check?.SetStatus(ActivityStatusCode.Error);
            throw;
        }
        finally
        {
            owned?.Dispose();
        }
    }

    static int Count(SourceCheckReport report, string status) =>
        report.Counts.TryGetValue(status, out var count) ? count : 0;

    static string? TryRoot()
    {
        try { return RepoPaths.Root(); }
        catch (InvalidOperationException) { return null; }
    }
}
