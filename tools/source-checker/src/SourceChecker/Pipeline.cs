namespace SourceChecker;

public sealed class SourceCheckPipeline
{
    readonly IFactSource _facts;
    readonly IPageFetcher _pages;
    readonly ISupportJudge _judge;
    readonly string _mode;
    readonly string? _providerNote;
    readonly IClock _clock;

    public SourceCheckPipeline(IFactSource facts, IPageFetcher pages, ISupportJudge judge, string mode, string? providerNote, IClock? clock = null)
    {
        _facts = facts;
        _pages = pages;
        _judge = judge;
        _mode = mode;
        _providerNote = providerNote;
        _clock = clock ?? new SystemClock();
    }

    public async Task<SourceCheckReport> RunAsync(FactQuery query, CancellationToken cancellationToken)
    {
        var facts = await _facts.LoadAsync(query, cancellationToken).ConfigureAwait(false);
        var findings = new List<FactFinding>();
        foreach (var group in facts.GroupBy(fact => Normal(fact.SourceUrl)))
        {
            var page = await LoadPage(group.First().SourceUrl, cancellationToken).ConfigureAwait(false);
            foreach (var fact in group)
                findings.Add(await JudgeOne(fact, page, cancellationToken).ConfigureAwait(false));
        }

        var counts = new Dictionary<string, int>
        {
            ["supported"] = findings.Count(f => f.Status == "supported"),
            ["needs_a_look"] = findings.Count(f => f.Status == "needs_a_look"),
            ["not_supported"] = findings.Count(f => f.Status == "not_supported"),
            ["source_dead"] = findings.Count(f => f.Status == "source_dead"),
        };
        var generated = _clock.UtcNow;
        return new SourceCheckReport
        {
            GeneratedOn = generated.ToString("yyyy-MM-dd"),
            Mode = _mode,
            Provider = _judge.Name,
            ProviderNote = _providerNote,
            DatabaseChanged = false,
            DatabaseWrites = 0,
            Summary = Summary(_mode, findings.Count, counts),
            Counts = counts,
            Findings = findings,
        };
    }

    async Task<PageSnapshot> LoadPage(string original, CancellationToken cancellationToken)
    {
        if (!Uri.TryCreate(original.Trim(), UriKind.Absolute, out var uri) || !HostRules.IsHttp(uri))
            return Pages.Make(original, FetchOutcome.NetworkError, "The source address is not an http(s) URL.", cacheable: false);
        return await _pages.FetchAsync(uri, cancellationToken).ConfigureAwait(false);
    }

    async Task<FactFinding> JudgeOne(StoredFact fact, PageSnapshot page, CancellationToken cancellationToken)
    {
        var check = DeterministicChecker.Evaluate(fact, page);
        LlmJudgment? llm = null;
        if (check.Status == SupportStatus.NeedsALook
            && page.Outcome == FetchOutcome.Fetched
            && !page.ContainedInstructions
            && page.Text.Length > 0)
        {
            llm = await _judge.JudgeAsync(new JudgeInput
            {
                Fact = fact,
                PageText = page.Text,
                PageContainedInstructions = page.ContainedInstructions,
                DeterministicStatus = check.Status,
            }, cancellationToken).ConfigureAwait(false);
        }
        var merged = JudgmentMerger.Apply(check.Status, check.Reasons, llm);
        var fix = FixProposer.Propose(fact, page, merged.Status, merged.Reasons, merged.ModelSuggestion);
        return new FactFinding
        {
            FactId = fact.Id,
            IdeaSlug = fact.IdeaSlug,
            IdeaTitle = fact.IdeaTitle,
            Field = fact.Field,
            Value = fact.Value,
            Unit = fact.Unit,
            SourceUrl = fact.SourceUrl,
            SourceType = fact.SourceType,
            CheckedOn = fact.CheckedOn,
            StoredStatus = fact.StoredStatus,
            Status = StatusText.Code(merged.Status),
            Reasons = merged.Reasons,
            Details = check.Details,
            EvidenceSnippet = check.EvidenceSnippet,
            PageContainedInstructions = page.ContainedInstructions,
            ModelNote = merged.ModelNote,
            ProposedFix = fix,
            HttpStatus = page.StatusCode,
            FinalUrl = page.FinalUrl,
        };
    }

    static string Summary(string mode, int total, IReadOnlyDictionary<string, int> counts)
    {
        var where = mode == "fixtures"
            ? "This run used saved pages in the repository. It did not open the live web and it did not read the database."
            : "This run read the local database and opened the cited pages. It did not change the database or any published fact.";
        return $"{where} Checked {total} facts. Supported: {counts["supported"]}. Needs a look: {counts["needs_a_look"]}. Not supported: {counts["not_supported"]}. Source dead: {counts["source_dead"]}.";
    }

    static string Normal(string url) => (url ?? "").Trim().TrimEnd('/');
}

public static class RepoPaths
{
    public static string Root()
    {
        var fromEnv = Environment.GetEnvironmentVariable("SOURCE_CHECKER_ROOT");
        if (!string.IsNullOrWhiteSpace(fromEnv) && IsRoot(fromEnv)) return Path.GetFullPath(fromEnv);
        foreach (var start in new[] { AppContext.BaseDirectory, Directory.GetCurrentDirectory() })
        {
            var dir = new DirectoryInfo(start);
            while (dir is not null)
            {
                if (IsRoot(dir.FullName)) return dir.FullName;
                dir = dir.Parent;
            }
        }
        throw new InvalidOperationException("Could not find the repository root. Set SOURCE_CHECKER_ROOT.");
    }

    public static bool IsRoot(string path) =>
        Directory.Exists(Path.Combine(path, "research", "ideas"))
        && Directory.Exists(Path.Combine(path, "docs"));

    public static string Fixtures(string root) => Path.Combine(root, "tools", "source-checker", "fixtures");
    public static string Reports(string root) => Path.Combine(root, "docs", "reports");
    public static string Cache(string root) => Path.Combine(root, "tools", "source-checker", ".cache");
}
