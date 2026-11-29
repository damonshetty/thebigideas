namespace SourceChecker;

public static class Cli
{
    public static async Task<int> RunAsync(
        string[] args,
        IReadOnlyDictionary<string, string?>? env = null,
        TextWriter? output = null,
        TextWriter? error = null,
        CancellationToken cancellationToken = default)
    {
        output ??= Console.Out;
        error ??= Console.Error;
        env ??= EnvironmentVariables();
        if (args.Any(arg => arg is "--help" or "-h"))
        {
            output.WriteLine(Help);
            return 0;
        }
        try
        {
            var options = Options.Parse(args);
            var root = RepoPaths.Root();
            var reportDir = options.Out ?? RepoPaths.Reports(root);
            var (judge, _, providerNote) = JudgeFactory.Select(env);
            options = options with { ProviderNote = providerNote };

            PolitePageFetcher? live = null;
            try
            {
                SourceCheckPipeline pipeline;
                if (options.Fixtures)
                {
                    var fixtures = options.FixturesDir ?? RepoPaths.Fixtures(root);
                    pipeline = new SourceCheckPipeline(new FixtureFactSource(fixtures), new FixturePageFetcher(fixtures), judge, "fixtures", options.ProviderNote);
                }
                else
                {
                    var url = DatabaseUrl.Resolve(env, root);
                    if (string.IsNullOrWhiteSpace(url))
                        throw new InvalidOperationException("No database address is set. Set SOURCE_CHECKER_DATABASE_URL, or run with --fixtures.");
                    var allowRemote = string.Equals(DatabaseUrl.First(env, "SOURCE_CHECKER_ALLOW_REMOTE"), "true", StringComparison.Ordinal);
                    var connection = ConnectionGuard.RequireReadOnly(url, allowRemote);
                    var cache = options.NoCache ? null : new PageCache(options.Cache ?? RepoPaths.Cache(root), new SystemClock());
                    live = PolitePageFetcher.CreateLive(new FetcherOptions
                    {
                        PerHostDelay = TimeSpan.FromMilliseconds(Math.Max(0, options.DelayMs)),
                        Timeout = TimeSpan.FromSeconds(Math.Max(1, options.TimeoutSeconds)),
                    }, cache, new SystemClock());
                    pipeline = new SourceCheckPipeline(new PostgresFactSource(connection), live, judge, "database", options.ProviderNote);
                }

                var report = await pipeline.RunAsync(new FactQuery
                {
                    IncludeExamples = options.IncludeExamples || options.Fixtures,
                    IdeaSlug = options.Idea,
                    Limit = options.Limit,
                }, cancellationToken).ConfigureAwait(false);
                var paths = ReportWriter.Write(report, reportDir, options.Name, DateTimeOffset.UtcNow);
                output.WriteLine($"{report.Summary} Wrote {paths.MarkdownPath}");
                return 0;
            }
            finally
            {
                live?.Dispose();
            }
        }
        catch (InvalidOperationException ex)
        {
            error.WriteLine(ex.Message);
            return 2;
        }
        catch (Exception)
        {
            error.WriteLine("The source check failed before it could write a report. Nothing was changed.");
            return 1;
        }
    }

    public static IReadOnlyDictionary<string, string?> EnvironmentVariables()
    {
        var map = new Dictionary<string, string?>(StringComparer.Ordinal);
        foreach (System.Collections.DictionaryEntry entry in Environment.GetEnvironmentVariables())
        {
            if (entry.Key is string key) map[key] = entry.Value as string;
        }
        return map;
    }

    public const string Help =
        """
        Source checker for The Big Ideas. Read-only. It never edits the database or a published fact.

          dotnet run --project tools/source-checker/src/SourceChecker -- --fixtures
          dotnet run --project tools/source-checker/src/SourceChecker -- --db

        --fixtures     Use the saved pages in tools/source-checker/fixtures. No live web, no database.
        --db           Read facts from the local Postgres database on port 5544 and open the cited pages.
        --out DIR      Where to write the Markdown and JSON report. Default: docs/reports
        --name NAME    File name without an extension. Default: source-check-date-time
        --idea SLUG    Check one idea only.
        --limit N      Stop after N facts.
        --include-examples
                       Include EXAMPLE rows. The database run skips them unless you set this.
                       Fixture runs always include the saved facts.
        --delay-ms N   Wait at least this long between fetches to the same site. Default: 1000.
        --timeout-seconds N
                       Give each fetch this long. Default: 15.
        --no-cache     Do not reuse a saved copy of a page.
        --cache DIR    Where fetched pages are saved. Default: tools/source-checker/.cache

        Statuses: supported, needs a look, not supported, source dead.
        The judge is the mock unless SOURCE_CHECKER_PROVIDER is exactly azure and the Azure settings are present.
        Wikipedia and aggregator sites are leads only, never a replacement source.
        """;

    public sealed record Options
    {
        public bool Fixtures { get; init; }
        public bool Database { get; init; }
        public string? Out { get; init; }
        public string? Name { get; init; }
        public string? Idea { get; init; }
        public int? Limit { get; init; }
        public bool IncludeExamples { get; init; }
        public int DelayMs { get; init; } = 1000;
        public int TimeoutSeconds { get; init; } = 15;
        public bool NoCache { get; init; }
        public string? Cache { get; init; }
        public string? FixturesDir { get; init; }
        public string? ProviderNote { get; init; }

        public static Options Parse(string[] args)
        {
            bool fixtures = false, database = false, examples = false, noCache = false;
            string? output = null, name = null, idea = null, cache = null, fixturesDir = null;
            int? limit = null;
            var delay = 1000;
            var timeout = 15;
            for (var i = 0; i < args.Length; i++)
            {
                var arg = args[i];
                string Next(string flag)
                {
                    if (i + 1 >= args.Length || args[i + 1].StartsWith('-'))
                        throw new InvalidOperationException($"Missing a value after {flag}.");
                    return args[++i];
                }
                switch (arg)
                {
                    case "--fixtures": fixtures = true; break;
                    case "--db": database = true; break;
                    case "--include-examples": examples = true; break;
                    case "--no-cache": noCache = true; break;
                    case "--out": output = Next(arg); break;
                    case "--name": name = Next(arg); break;
                    case "--idea": idea = Next(arg); break;
                    case "--cache": cache = Next(arg); break;
                    case "--fixtures-dir": fixturesDir = Next(arg); break;
                    case "--limit":
                        if (!int.TryParse(Next(arg), out var parsed) || parsed < 1)
                            throw new InvalidOperationException("--limit needs a positive number.");
                        limit = parsed;
                        break;
                    case "--delay-ms":
                        if (!int.TryParse(Next(arg), out delay) || delay < 0)
                            throw new InvalidOperationException("--delay-ms needs a number that is zero or more.");
                        break;
                    case "--timeout-seconds":
                        if (!int.TryParse(Next(arg), out timeout) || timeout < 1)
                            throw new InvalidOperationException("--timeout-seconds needs a positive number.");
                        break;
                    default:
                        throw new InvalidOperationException($"Unknown option: {arg}");
                }
            }
            if (fixtures == database)
                throw new InvalidOperationException("Choose one of --fixtures or --db.");
            return new Options
            {
                Fixtures = fixtures,
                Database = database,
                Out = output,
                Name = name,
                Idea = idea,
                Limit = limit,
                IncludeExamples = examples,
                DelayMs = delay,
                TimeoutSeconds = timeout,
                NoCache = noCache,
                Cache = cache,
                FixturesDir = fixturesDir,
            };
        }
    }
}
