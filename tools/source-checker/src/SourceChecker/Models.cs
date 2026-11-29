namespace SourceChecker;

/// <summary>What the checker tells Damon about one stored fact. It never edits the fact.</summary>
public enum SupportStatus
{
    Supported,
    NeedsALook,
    NotSupported,
    SourceDead,
}

public enum FetchOutcome
{
    Fetched,
    NotFound,
    ServerError,
    Blocked,
    RobotsDenied,
    RobotsUnreadable,
    Timeout,
    NetworkError,
    RefusedPrivateHost,
    NonText,
    Unusable,
}

public sealed record StoredFact
{
    public int Id { get; init; }
    public string IdeaSlug { get; init; } = "";
    public string IdeaTitle { get; init; } = "";
    public bool IsExample { get; init; }
    public string Field { get; init; } = "";
    public string Kind { get; init; } = "impact";
    public string? Supports { get; init; }
    public string? Value { get; init; }
    public string? Unit { get; init; }
    public string SourceUrl { get; init; } = "";
    public string SourceType { get; init; } = "";
    public string CheckedOn { get; init; } = "";
    public string? StoredStatus { get; init; }
    public string? SourceNote { get; init; }

    public string ComparedText =>
        string.Join(" ", new[] { Value, Unit }.Where(s => !string.IsNullOrWhiteSpace(s))).Trim();
}

public sealed record PageSnapshot
{
    public string RequestedUrl { get; init; } = "";
    public string? FinalUrl { get; init; }
    public int? StatusCode { get; init; }
    public string? ContentType { get; init; }
    public string Text { get; init; } = "";
    public FetchOutcome Outcome { get; init; }
    public string? Error { get; init; }
    public bool FromCache { get; init; }
    public bool Truncated { get; init; }
    public bool ContainedInstructions { get; init; }
    public bool Cacheable { get; init; }
    public IReadOnlyList<string> Links { get; init; } = Array.Empty<string>();
}

public sealed record NumberClaim(string Literal, string Mantissa, string? Scale, long? IntegerForm);

public sealed record Claims(
    string? Quote,
    IReadOnlyList<NumberClaim> Numbers,
    IReadOnlyList<string> Names,
    IReadOnlyList<string> Years);

public sealed record CheckOutcome(
    SupportStatus Status,
    IReadOnlyList<string> Reasons,
    IReadOnlyList<string> Details,
    string? EvidenceSnippet);

public sealed record LeadLink(string Url, string Why);

public sealed record ProposedFix
{
    public string Summary { get; init; } = "";
    public string? ReplacementUrl { get; init; }
    public string ReplacementClass { get; init; } = "none";
    public bool Checked { get; init; }
    public bool Applied { get; init; }
    public IReadOnlyList<LeadLink> Leads { get; init; } = Array.Empty<LeadLink>();
}

public sealed record FactFinding
{
    public int FactId { get; init; }
    public string IdeaSlug { get; init; } = "";
    public string IdeaTitle { get; init; } = "";
    public string Field { get; init; } = "";
    public string? Value { get; init; }
    public string? Unit { get; init; }
    public string SourceUrl { get; init; } = "";
    public string SourceType { get; init; } = "";
    public string CheckedOn { get; init; } = "";
    public string? StoredStatus { get; init; }
    public string Status { get; init; } = "";
    public IReadOnlyList<string> Reasons { get; init; } = Array.Empty<string>();
    public IReadOnlyList<string> Details { get; init; } = Array.Empty<string>();
    public string? EvidenceSnippet { get; init; }
    public bool PageContainedInstructions { get; init; }
    public string? ModelNote { get; init; }
    public ProposedFix? ProposedFix { get; init; }
    public int? HttpStatus { get; init; }
    public string? FinalUrl { get; init; }
}

public sealed record SourceCheckReport
{
    public string GeneratedOn { get; init; } = "";
    public string Mode { get; init; } = "";
    public string Provider { get; init; } = "mock";
    public string? ProviderNote { get; init; }
    public bool DatabaseChanged { get; init; }
    public int DatabaseWrites { get; init; }
    public string Summary { get; init; } = "";
    public IReadOnlyDictionary<string, int> Counts { get; init; } = new Dictionary<string, int>();
    public IReadOnlyList<FactFinding> Findings { get; init; } = Array.Empty<FactFinding>();
}

public static class StatusText
{
    public static string Code(SupportStatus status) => status switch
    {
        SupportStatus.Supported => "supported",
        SupportStatus.NeedsALook => "needs_a_look",
        SupportStatus.NotSupported => "not_supported",
        SupportStatus.SourceDead => "source_dead",
        _ => "needs_a_look",
    };

    public static string Phrase(SupportStatus status) => status switch
    {
        SupportStatus.Supported => "supported",
        SupportStatus.NeedsALook => "needs a look",
        SupportStatus.NotSupported => "not supported",
        SupportStatus.SourceDead => "source dead",
        _ => "needs a look",
    };

    public static string Explain(string code) => code switch
    {
        "quote_matched" => "The stored wording is on the page.",
        "quote_missing" => "The stored wording was not on the page.",
        "number_matched" => "A key number in the fact is on the page.",
        "number_missing" => "A key number in the fact was not on the page.",
        "name_matched" => "A name in the fact is on the page.",
        "name_missing" => "A name in the fact was not on the page.",
        "date_matched" => "A date in the fact is on the page.",
        "date_missing" => "A date in the fact was not on the page.",
        "nothing_distinctive" => "The fact has no quotation, key number, name, or date that can be checked on its own.",
        "too_short" => "The page had too little text to judge. It may be a script, a challenge page, or an empty file.",
        "truncated" => "The page was longer than the checker reads, so a missing phrase is not treated as proof.",
        "page_not_found" => "The page returned 'not found'.",
        "page_error" => "The site returned a server error.",
        "timed_out" => "The site did not answer in time.",
        "network_error" => "The page could not be opened.",
        "blocked" => "The site refused the checker. Open the page in a browser.",
        "robots_denied" => "The site's robots.txt asks bots not to fetch this page. It was not fetched.",
        "robots_unreadable" => "robots.txt could not be read, so the page was not fetched.",
        "private_host_refused" => "The address points at a private or local machine. It was not opened.",
        "non_text" => "The file is not a web page (for example a PDF). The wording was not extracted.",
        "unacceptable_host" => "This site is a lead only. Wikipedia, aggregators, and archive copies are not acceptable published sources.",
        "instructions_in_page" => "The page contained text that looks like an instruction to an assistant. That text was not followed.",
        "model_not_supported" => "The optional model, quoting words that are on the page, also says the page does not support the fact. This is still only a proposal.",
        _ => code,
    };
}
