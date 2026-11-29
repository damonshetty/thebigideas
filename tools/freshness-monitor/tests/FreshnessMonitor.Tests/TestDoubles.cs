using System.Net;
using System.Text;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using SourceChecker;

namespace FreshnessMonitor.Tests;

static class Samples
{
    public const string Sentence = "The stored wording is a unique sentence about penicillin research for this check.";

    public static string Page(string sentence)
    {
        var filler = string.Join(' ', Enumerable.Repeat("detail", 40));
        return $"<html><body><p>{sentence} {filler}</p></body></html>";
    }

    public static StoredFact Fact(int id, string url, bool example = false, string? note = null) => new()
    {
        Id = id,
        IdeaSlug = example ? "example-penicillin" : "penicillin",
        IdeaTitle = example ? "EXAMPLE penicillin" : "Penicillin",
        IsExample = example,
        Field = "A stored field",
        Value = Sentence,
        SourceUrl = url,
        SourceType = "official",
        CheckedOn = "2026-11-06",
        StoredStatus = "confirmed",
        SourceNote = note,
    };

    public static HttpResponseMessage Text(HttpStatusCode status, string body, HttpRequestMessage request) =>
        new(status)
        {
            Content = new StringContent(body, Encoding.UTF8, "text/html"),
            RequestMessage = request,
        };
}

sealed class ManualClock : IClock
{
    public DateTimeOffset UtcNow { get; set; } = new(2026, 11, 28, 12, 0, 0, TimeSpan.Zero);
    public List<TimeSpan> Delays { get; } = [];

    public Task Delay(TimeSpan time, CancellationToken cancellationToken)
    {
        Delays.Add(time);
        UtcNow += time;
        return Task.CompletedTask;
    }
}

sealed class ScriptedHandler : HttpMessageHandler
{
    readonly Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> _handle;
    public List<Uri> Uris { get; } = [];
    public List<string> UserAgents { get; } = [];

    public ScriptedHandler(Func<HttpRequestMessage, CancellationToken, HttpResponseMessage> handle)
        : this((request, _) => Task.FromResult(handle(request, CancellationToken.None))) { }

    public ScriptedHandler(Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> handle) => _handle = handle;

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        Uris.Add(request.RequestUri!);
        UserAgents.Add(request.Headers.UserAgent?.ToString() ?? "");
        return await _handle(request, cancellationToken).ConfigureAwait(false);
    }
}

sealed class MemoryReportStore : IReportStore
{
    public List<StoredReport> Reports { get; } = [];
    public Task EnsureAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    public Task SaveAsync(StoredReport report, CancellationToken cancellationToken)
    {
        Reports.Add(report);
        return Task.CompletedTask;
    }
}

sealed class RecordingFacts : IFactSource
{
    public List<StoredFact> Rows { get; } = [];
    public FactQuery? Query { get; private set; }

    public Task<IReadOnlyList<StoredFact>> LoadAsync(FactQuery query, CancellationToken cancellationToken)
    {
        Query = query;
        IEnumerable<StoredFact> rows = Rows;
        if (!query.IncludeExamples) rows = rows.Where(fact => !fact.IsExample);
        if (!string.IsNullOrWhiteSpace(query.IdeaSlug))
            rows = rows.Where(fact => string.Equals(fact.IdeaSlug, query.IdeaSlug, StringComparison.OrdinalIgnoreCase));
        if (query.Limit is > 0 and var limit) rows = rows.Take(limit);
        return Task.FromResult<IReadOnlyList<StoredFact>>(rows.ToList());
    }
}

sealed class RecordingRunner : IFreshnessRunner
{
    public int Calls { get; private set; }
    public FreshnessSettings? Seen { get; private set; }

    public Task<FreshnessRunResult> RunAsync(FreshnessSettings settings, CancellationToken cancellationToken)
    {
        Calls++;
        Seen = settings;
        var report = new SourceCheckReport
        {
            Summary = "Checked 0 facts.",
            DatabaseChanged = false,
            DatabaseWrites = 0,
            Counts = new Dictionary<string, int>(),
        };
        return Task.FromResult(new FreshnessRunResult(report, "Checked 0 facts.\n", "source-check-test"));
    }
}

static class HostLog
{
    public static ILogger<T> None<T>() => NullLogger<T>.Instance;
}
