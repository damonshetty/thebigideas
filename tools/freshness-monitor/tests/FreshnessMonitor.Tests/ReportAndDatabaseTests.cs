using System.Net;
using System.Net.Sockets;
using System.Text.Json;
using Azure.Storage.Blobs;
using SourceChecker;

namespace FreshnessMonitor.Tests;

public class ReportAndDatabaseTests
{
    [Fact]
    public async Task A_dead_page_is_not_retried_and_the_database_is_not_written()
    {
        var pageCalls = 0;
        var handler = new ScriptedHandler((request, _) =>
        {
            if (request.RequestUri!.AbsolutePath == "/robots.txt")
                return Samples.Text(HttpStatusCode.NotFound, "", request);
            pageCalls++;
            return Samples.Text(HttpStatusCode.NotFound, "gone", request);
        });
        var result = await Run(handler, [Samples.Fact(3, "https://gone.test/missing", note: "Official page: https://www.nobelprize.org/prizes/medicine/1945/summary/")]);

        Assert.Equal(1, pageCalls);
        Assert.Equal("source_dead", result.Result.Report.Findings.Single().Status);
        Assert.Equal(404, result.Result.Report.Findings.Single().HttpStatus);
        Assert.False(result.Result.Report.Findings.Single().ProposedFix!.Applied);
        Assert.Equal("https://www.nobelprize.org/prizes/medicine/1945/summary/", result.Result.Report.Findings.Single().ProposedFix!.ReplacementUrl);
        Assert.DoesNotContain(handler.Uris, uri => uri.Host.Contains("nobelprize", StringComparison.OrdinalIgnoreCase));
        Assert.Contains("Source dead", result.Result.Report.Summary, StringComparison.Ordinal);
        Assert.Contains("Database writes: 0", result.Result.Summary, StringComparison.Ordinal);
        Assert.Contains("Database changed: no", result.Result.Summary, StringComparison.Ordinal);
        Assert.Contains("Proposed replacements were not applied", result.Result.Summary, StringComparison.Ordinal);
        FunctionTests.AssertStoredReport(result.Store, result.Result);
    }

    [Fact]
    public async Task A_timeout_becomes_source_dead_after_the_retries()
    {
        var pageCalls = 0;
        var handler = new ScriptedHandler(async (request, token) =>
        {
            if (request.RequestUri!.AbsolutePath == "/robots.txt")
                return Samples.Text(HttpStatusCode.NotFound, "", request);
            pageCalls++;
            await Task.Delay(Timeout.Infinite, token);
            return Samples.Text(HttpStatusCode.OK, "late", request);
        });
        var result = await Run(
            handler,
            [Samples.Fact(4, "https://timeout.test/slow")],
            new Dictionary<string, string?>
            {
                ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
                ["FRESHNESS_TIMEOUT_SECONDS"] = "1",
                ["FRESHNESS_MAX_RETRIES"] = "1",
                ["FRESHNESS_RETRY_BACKOFF_SECONDS"] = "2",
            });

        Assert.Equal(2, pageCalls);
        Assert.Equal("source_dead", result.Result.Report.Findings.Single().Status);
        Assert.Contains("timed_out", result.Result.Report.Findings.Single().Reasons);
        Assert.Equal(0, result.Result.Report.DatabaseWrites);
        Assert.Contains(TimeSpan.FromSeconds(2), result.Clock.Delays);
    }

    [Fact]
    public async Task The_same_report_is_written_to_a_folder()
    {
        var directory = Path.Combine(Path.GetTempPath(), "freshness-folder-" + Guid.NewGuid().ToString("n"));
        var handler = OkPage();
        var facts = new RecordingFacts { Rows = { Samples.Fact(1, "https://folder.test/page") } };
        var clock = new ManualClock();
        var runner = new FreshnessRunner(new FreshnessDependencies
        {
            Facts = facts,
            Handler = handler,
            Clock = clock,
            Environment = new Dictionary<string, string?>(),
        });
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["FRESHNESS_STORAGE"] = "folder",
            ["FRESHNESS_REPORT_FOLDER"] = directory,
            ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
        });

        var result = await runner.RunAsync(settings, CancellationToken.None);

        var markdown = File.ReadAllText(Path.Combine(directory, result.Stem + ".md"));
        var json = File.ReadAllText(Path.Combine(directory, result.Stem + ".json"));
        var summary = File.ReadAllText(Path.Combine(directory, result.Stem + ".summary.txt"));
        Assert.Equal(ReportWriter.RenderMarkdown(result.Report), markdown);
        Assert.Equal(JsonSerializer.Serialize(result.Report, JsonOptions.Write) + "\n", json);
        Assert.Equal(result.Summary, summary);
        Assert.Equal(0, result.Report.DatabaseWrites);
        Directory.Delete(directory, recursive: true);
    }

    [Fact]
    public async Task The_report_is_written_to_blob_storage()
    {
        var connection = AzuriteConnection();
        if (connection is null)
        {
            if (string.Equals(Environment.GetEnvironmentVariable("CI"), "true", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Azurite is not accepting connections on 127.0.0.1:10000.");
            return;
        }

        var containerName = "fr" + Guid.NewGuid().ToString("n")[..20];
        var container = new BlobContainerClient(connection, containerName);
        var handler = OkPage();
        var runner = new FreshnessRunner(new FreshnessDependencies
        {
            Facts = new RecordingFacts { Rows = { Samples.Fact(1, "https://blob.test/page") } },
            Handler = handler,
            Clock = new ManualClock(),
            Store = new BlobReportStore(container),
        });
        try
        {
            var result = await runner.RunAsync(QuietSettings(), CancellationToken.None);
            var markdown = await ReadBlob(container, result.Stem + ".md");
            var json = await ReadBlob(container, result.Stem + ".json");
            var summary = await ReadBlob(container, result.Stem + ".summary.txt");
            Assert.Equal(ReportWriter.RenderMarkdown(result.Report), markdown);
            Assert.Equal(JsonSerializer.Serialize(result.Report, JsonOptions.Write) + "\n", json);
            Assert.Contains("Nothing in the database was changed", markdown, StringComparison.Ordinal);
            Assert.Contains("Database writes: 0", summary, StringComparison.Ordinal);
            Assert.Equal(0, result.Report.DatabaseWrites);
            Assert.False(result.Report.DatabaseChanged);
            Assert.All(result.Report.Findings, finding => Assert.False(finding.ProposedFix!.Applied));
        }
        finally
        {
            await container.DeleteIfExistsAsync();
        }
    }

    [Fact]
    public async Task A_remote_database_is_refused_before_any_fetch()
    {
        var handler = new ScriptedHandler((Func<HttpRequestMessage, CancellationToken, HttpResponseMessage>)((_, _) =>
            throw new InvalidOperationException("the page was fetched")));
        var runner = new FreshnessRunner(new FreshnessDependencies
        {
            Handler = handler,
            Store = new MemoryReportStore(),
            Clock = new ManualClock(),
        });
        var settings = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["SOURCE_CHECKER_DATABASE_URL"] = "postgresql://reader:super-secret@db.example.com:5544/thebigideas",
        });

        var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => runner.RunAsync(settings, CancellationToken.None));
        Assert.DoesNotContain("super-secret", ex.Message, StringComparison.Ordinal);
        Assert.Contains("not on this machine", ex.Message, StringComparison.Ordinal);
        Assert.Empty(handler.Uris);
    }

    [Fact]
    public void The_database_guard_stays_on_localhost_port_5544()
    {
        var local = FreshnessDatabase.ConnectionString(
            FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
            {
                ["SOURCE_CHECKER_DATABASE_URL"] = "postgresql://reader:super-secret@127.0.0.1:5544/thebigideas",
            }),
            new Dictionary<string, string?>(),
            repoRoot: null);
        Assert.Contains("Host=127.0.0.1", local, StringComparison.Ordinal);
        Assert.Contains("Port=5544", local, StringComparison.Ordinal);
        Assert.Contains("default_transaction_read_only=on", local, StringComparison.Ordinal);

        var wrongPort = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["SOURCE_CHECKER_DATABASE_URL"] = "Host=localhost;Port=5432;Database=thebigideas",
        });
        var port = Assert.Throws<InvalidOperationException>(() => FreshnessDatabase.ConnectionString(wrongPort, new Dictionary<string, string?>(), null));
        Assert.Contains("5544", port.Message, StringComparison.Ordinal);

        var remote = FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["SOURCE_CHECKER_DATABASE_URL"] = "postgresql://reader:super-secret@10.0.0.8:5544/thebigideas",
            ["SOURCE_CHECKER_ALLOW_REMOTE"] = "true",
        });
        var allowed = FreshnessDatabase.ConnectionString(remote, new Dictionary<string, string?>(), null);
        Assert.Contains("default_transaction_read_only=on", allowed, StringComparison.Ordinal);
    }

    [Fact]
    public void The_monitor_source_has_no_statements_that_change_rows()
    {
        var root = RepoPaths.Root();
        var dir = Path.Combine(root, "tools", "freshness-monitor", "src");
        var text = string.Join('\n', Directory.GetFiles(dir, "*.cs", SearchOption.AllDirectories).Select(File.ReadAllText));
        foreach (var word in new[] { "INSERT ", "UPDATE ", "DELETE ", "DROP ", "ALTER ", "TRUNCATE " })
            Assert.DoesNotContain(word, text, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("PostgresFactSource", text, StringComparison.Ordinal);
        Assert.Contains("ConnectionGuard.RequireReadOnly", text, StringComparison.Ordinal);
        Assert.DoesNotContain("ExecuteNonQuery", text, StringComparison.Ordinal);
        Assert.Contains("SELECT", FactSql.SelectFacts, StringComparison.Ordinal);
        foreach (var word in new[] { "INSERT ", "UPDATE ", "DELETE ", "DROP ", "ALTER ", "TRUNCATE " })
            Assert.DoesNotContain(word, FactSql.SelectFacts, StringComparison.OrdinalIgnoreCase);

        var project = File.ReadAllText(Path.Combine(dir, "FreshnessMonitor", "FreshnessMonitor.csproj"));
        foreach (var banned in new[] { "ApplicationInsights", "Azure.Monitor", "Playwright", "Puppeteer", "Selenium" })
            Assert.DoesNotContain(banned, project, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("Mozilla", text, StringComparison.Ordinal);
        Assert.DoesNotContain("Headless", text, StringComparison.OrdinalIgnoreCase);
    }

    static async Task<RunOutcome> Run(ScriptedHandler handler, IReadOnlyList<StoredFact> facts, IReadOnlyDictionary<string, string?>? env = null)
    {
        env ??= new Dictionary<string, string?>
        {
            ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
            ["FRESHNESS_MAX_RETRIES"] = "2",
        };
        var source = new RecordingFacts();
        source.Rows.AddRange(facts);
        var clock = new ManualClock();
        var store = new MemoryReportStore();
        var runner = new FreshnessRunner(new FreshnessDependencies
        {
            Facts = source,
            Handler = handler,
            Clock = clock,
            Store = store,
        });
        var result = await runner.RunAsync(FreshnessSettings.FromEnvironment(env), CancellationToken.None);
        return new RunOutcome(result, store, clock);
    }

    static ScriptedHandler OkPage() => new(Ok); 

    static HttpResponseMessage Ok(HttpRequestMessage request, CancellationToken cancellationToken) =>
        request.RequestUri!.AbsolutePath == "/robots.txt"
            ? Samples.Text(HttpStatusCode.NotFound, "", request)
            : Samples.Text(HttpStatusCode.OK, Samples.Page(Samples.Sentence), request);

    static FreshnessSettings QuietSettings() => FreshnessSettings.FromEnvironment(new Dictionary<string, string?>
    {
        ["FRESHNESS_PER_HOST_INTERVAL_SECONDS"] = "0",
    });

    static async Task<string> ReadBlob(BlobContainerClient container, string name)
    {
        var download = await container.GetBlobClient(name).DownloadContentAsync();
        return download.Value.Content.ToString();
    }

    static string? AzuriteConnection()
    {
        if (!PortOpen(10000)) return null;
        var fromEnv = Environment.GetEnvironmentVariable("FRESHNESS_AZURITE_CONNECTION");
        if (!string.IsNullOrWhiteSpace(fromEnv)) return fromEnv.Trim();
        // Microsoft publishes this key for the Azurite emulator. It is not a production credential.
        // https://github.com/Azure/Azurite#connection-strings
        return "DefaultEndpointsProtocol=http;AccountName=devstoreaccount1;AccountKey=Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==;BlobEndpoint=http://127.0.0.1:10000/devstoreaccount1;";
    }

    static bool PortOpen(int port)
    {
        try
        {
            using var client = new TcpClient();
            var task = client.ConnectAsync("127.0.0.1", port);
            return task.Wait(TimeSpan.FromMilliseconds(300)) && client.Connected;
        }
        catch (Exception)
        {
            return false;
        }
    }

    sealed record RunOutcome(FreshnessRunResult Result, MemoryReportStore Store, ManualClock Clock);
}
