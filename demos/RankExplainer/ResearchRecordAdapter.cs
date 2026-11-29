using System.Text.Json;

namespace RankExplainer;

/// <summary>
/// Reads one research/ideas record and keeps only the bands, the v0.1 weights,
/// and whether a band call is still waiting for review. A call is pending when
/// the stored reason or edit history says "Damon to review". A call made at
/// Damon's request does not say that, so it is not flagged.
/// </summary>
public static class ResearchRecordAdapter
{
    public const string SupportedVersion = "0.1";

    public static readonly IReadOnlyList<CriterionWeight> TrialWeights = new CriterionWeight[]
    {
        new("reach", "Reach", 25),
        new("depth", "Depth of impact", 25),
        new("longevity", "Longevity", 15),
        new("enabling", "Enabling power", 15),
        new("recognition", "Recognition", 10),
        new("originality", "Originality", 10),
    };

    public static RankInput FromFile(string path) => FromJson(File.ReadAllText(path));

    public static RankInput FromJson(string json)
    {
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;
        var slug = StringProp(root, "slug");
        var title = StringProp(root, "title");
        if (!root.TryGetProperty("scoring", out var scoring) || scoring.ValueKind != JsonValueKind.Object)
            throw new RankInputException($"{slug} has no scoring object.");
        var version = StringProp(scoring, "method_version");
        if (version != SupportedVersion)
            throw new RankInputException(
                $"{slug} uses method v{version}. This demo only has weights for method v{SupportedVersion}.");
        var scoreStatus = scoring.TryGetProperty("status", out var status) && status.ValueKind == JsonValueKind.String
            ? status.GetString() ?? "draft"
            : "draft";
        if (!scoring.TryGetProperty("criteria", out var criteria) || criteria.ValueKind != JsonValueKind.Object)
            throw new RankInputException($"{slug} has no criterion bands.");

        var history = scoring.TryGetProperty("edit_history", out var historyEl) && historyEl.ValueKind == JsonValueKind.Array
            ? historyEl
            : default;

        var scores = new List<CriterionScore>();
        foreach (var weight in TrialWeights)
        {
            if (!criteria.TryGetProperty(weight.Key, out var item) || item.ValueKind != JsonValueKind.Object)
                throw new RankInputException($"{slug} has no {weight.Key} criterion.");
            ScoreBand? band = null;
            if (item.TryGetProperty("band", out var bandEl) && bandEl.ValueKind == JsonValueKind.String)
            {
                var text = bandEl.GetString();
                if (!string.IsNullOrWhiteSpace(text)) band = ScoreBand.Parse(text);
            }
            var reason = item.TryGetProperty("reason", out var reasonEl) && reasonEl.ValueKind == JsonValueKind.String
                ? reasonEl.GetString()
                : null;
            var pending = IsPendingReview(reason) || HistoryIsPending(history, weight.Key);
            scores.Add(new CriterionScore(weight.Key, band, pending));
        }

        // Research records are unconfirmed drafts. confirmed_by stays blank until a person confirms.
        return new RankInput(
            slug,
            title,
            version,
            "trial",
            string.IsNullOrWhiteSpace(scoreStatus) ? "draft" : scoreStatus,
            Confirmed: false,
            Final: false,
            TrialWeights,
            scores);
    }

    public static bool IsPendingReview(string? text) =>
        text?.Contains("Damon to review", StringComparison.OrdinalIgnoreCase) == true;

    static bool HistoryIsPending(JsonElement history, string key)
    {
        if (history.ValueKind != JsonValueKind.Array) return false;
        foreach (var item in history.EnumerateArray())
        {
            if (item.ValueKind != JsonValueKind.Object) continue;
            if (!item.TryGetProperty("criterion", out var criterion) || criterion.ValueKind != JsonValueKind.String)
                continue;
            if (!string.Equals(criterion.GetString(), key, StringComparison.Ordinal)) continue;
            var why = item.TryGetProperty("edited_why", out var whyEl) && whyEl.ValueKind == JsonValueKind.String
                ? whyEl.GetString()
                : null;
            if (IsPendingReview(why)) return true;
        }
        return false;
    }

    static string StringProp(JsonElement el, string name)
    {
        if (!el.TryGetProperty(name, out var property) || property.ValueKind != JsonValueKind.String)
            throw new RankInputException($"The idea record needs a string \"{name}\".");
        var value = property.GetString()?.Trim();
        if (string.IsNullOrEmpty(value))
            throw new RankInputException($"The idea record needs a string \"{name}\".");
        return value;
    }
}
