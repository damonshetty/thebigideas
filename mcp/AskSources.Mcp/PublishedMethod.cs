using System.Text.Json;

namespace AskSources.Mcp;

/// <summary>
/// The method in use on the site: v0.1, trial, from the seed record.
/// Band anchors in RUBRIC.md are still a draft and are not included.
/// </summary>
public static class PublishedMethod
{
    public const string Uri = "method://scoring/current";

    public static readonly PublishedMethodDocument Current = new(
        Uri: Uri,
        Id: "big-ideas-score",
        Version: "0.1",
        Status: "trial",
        StatusLabel: "Trial, to review",
        Approved: false,
        Scope: "global",
        WeightsTotal: 100,
        Changelog: "v0.1 criteria and weights accepted by Damon as a trial, to review. Harms shown as a sourced Downsides note, not scored.",
        Harms: "Shown, not scored. They sit in a separate Downsides section, each with a source and a checked-on date, and are never added to or subtracted from the Big Ideas Score.",
        PeoplesRank: "A separate opinion ranking from member votes. It never feeds the Big Ideas Score.",
        MissingData: "A score input with no sourced data is shown as \"No sourced data\". It is never guessed. The published range widens instead.",
        Bands: "not-published",
        BandsNote: "Band anchors are still a draft for review. They are not part of the method shown on the site, so this resource does not include them.",
        Note: "This is the method in use (trial), not an approved final version. A version in use is frozen: changing its weights creates a new draft, which is not used until it is approved. This resource does not set or change scores.",
        Rules: new[]
        {
            "Only facts confirmed by staff count. Each needs a source link, a checked-on date, and a named reviewer.",
            "Only official or primary sources count towards the Score. Reliable secondary sources may be shown with a label. Aggregators and Wikipedia are leads only and are never published.",
            "Secondary facts do not count towards the Score for now (decided 1 Nov 2026). This may be revisited.",
            "Every fact shows its source and the date it was checked.",
            "Every score shows the method version it was computed with.",
            "Harms and downsides are shown, not scored.",
            "Method changes only happen through a new version.",
        },
        Criteria: new PublishedCriterion[]
        {
            new("reach", "Reach", "How many people use or benefit", "Official statistics bodies, company filings, UN/WHO/ITU data", 25),
            new("depth", "Depth of impact", "Size of benefit per person", "Peer-reviewed studies, official health/economic data", 25),
            new("longevity", "Longevity", "How long it has delivered value and still does", "Dated primary records", 15),
            new("enabling", "Enabling power", "What else it made possible", "Patent offices, citation databases with a suitable licence", 15),
            new("recognition", "Recognition", "Major official honours", "Prize bodies' own laureate lists", 10),
            new("originality", "Originality", "First of its kind vs incremental", "Earliest primary record (patent, paper, filing)", 10),
        });

    static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    public static string Json { get; } = JsonSerializer.Serialize(Current, JsonOptions);
}

public sealed record PublishedMethodDocument(
    string Uri,
    string Id,
    string Version,
    string Status,
    string StatusLabel,
    bool Approved,
    string Scope,
    int WeightsTotal,
    string Changelog,
    string Harms,
    string PeoplesRank,
    string MissingData,
    string Bands,
    string BandsNote,
    string Note,
    IReadOnlyList<string> Rules,
    IReadOnlyList<PublishedCriterion> Criteria);

public sealed record PublishedCriterion(string Key, string Label, string Measures, string Evidence, int Weight);
