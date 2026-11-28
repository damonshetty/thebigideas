using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace RankExplainer;

public sealed class RankInputException : FormatException
{
    public RankInputException(string message) : base(message) { }
}

/// <summary>One band, such as 61-80. The ends are the stored bounds, not a midpoint.</summary>
public sealed record ScoreBand(decimal Low, decimal High)
{
    public string Text => $"{NumberText.Format(Low)}-{NumberText.Format(High)}";

    public static ScoreBand Parse(string text)
    {
        var match = BandPattern.Match(text.Trim());
        if (!match.Success)
            throw new RankInputException($"Band \"{text}\" is not a range like 61-80.");
        var low = decimal.Parse(match.Groups[1].Value, CultureInfo.InvariantCulture);
        var high = decimal.Parse(match.Groups[2].Value, CultureInfo.InvariantCulture);
        if (low < 0 || high > 100 || low > high)
            throw new RankInputException($"Band \"{text}\" is out of range.");
        return new ScoreBand(low, high);
    }

    static readonly System.Text.RegularExpressions.Regex BandPattern = new(
        @"^(\d+(?:\.\d+)?)\s*[\u2010\u2011\u2012\u2013\u2014\-]\s*(\d+(?:\.\d+)?)$",
        System.Text.RegularExpressions.RegexOptions.CultureInvariant | System.Text.RegularExpressions.RegexOptions.Compiled);
}

public sealed record CriterionWeight(string Key, string Label, int Weight);

public sealed record CriterionScore(string Key, ScoreBand? Band, bool PendingReview);

public sealed record DraftRange(decimal Low, decimal High, IReadOnlyList<string> Missing);

/// <summary>
/// The only facts the explainer is allowed to use: criterion bands, the weights
/// for the method version, and the pending-review flag on each band call.
/// </summary>
public sealed record RankInput(
    string Slug,
    string Title,
    string MethodVersion,
    string MethodStatus,
    string ScoreStatus,
    bool Confirmed,
    bool Final,
    IReadOnlyList<CriterionWeight> Weights,
    IReadOnlyList<CriterionScore> Criteria)
{
    public DraftRange Range => ComputeRange(Weights, Criteria);

    public CriterionScore ScoreFor(string key) =>
        Criteria.First(c => string.Equals(c.Key, key, StringComparison.Ordinal));

    public bool AllowsNumber(decimal number) => AllowedNumbers().Any(n => n == number);

    public bool HasBand(decimal low, decimal high) =>
        Criteria.Any(c => c.Band is { } band && band.Low == low && band.High == high);

    public string ToJson() => JsonSerializer.Serialize(ToDto(), JsonOptions);

    public static RankInput Parse(string json)
    {
        try
        {
            using var doc = JsonDocument.Parse(json);
            if (doc.RootElement.ValueKind != JsonValueKind.Object)
                throw new RankInputException("The score input must be a JSON object.");
            return Read(doc.RootElement);
        }
        catch (JsonException ex)
        {
            throw new RankInputException("The score input is not valid JSON. " + ex.Message);
        }
    }

    public static RankInput FromFile(string path) => Parse(File.ReadAllText(path));

    static RankInput Read(JsonElement root)
    {
        var slug = RequiredString(root, "slug");
        var title = RequiredString(root, "title");
        var version = RequiredString(root, "methodVersion");
        if (!VersionPattern.IsMatch(version))
            throw new RankInputException($"Method version \"{version}\" is not a version like 0.1.");
        var methodStatus = RequiredString(root, "methodStatus");
        var scoreStatus = RequiredString(root, "scoreStatus");
        var confirmed = RequiredBool(root, "confirmed");
        var final = RequiredBool(root, "final");
        var weights = ReadWeights(RequiredArray(root, "weights"));
        var criteria = ReadCriteria(RequiredArray(root, "criteria"), weights);
        var sum = weights.Sum(w => w.Weight);
        if (sum != 100)
            throw new RankInputException($"Weights must total 100. These total {sum}.");
        return new RankInput(slug, title, version, methodStatus, scoreStatus, confirmed, final, weights, criteria);
    }

    static IReadOnlyList<CriterionWeight> ReadWeights(JsonElement array)
    {
        var weights = new List<CriterionWeight>();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var item in array.EnumerateArray())
        {
            var key = RequiredString(item, "key");
            if (!seen.Add(key)) throw new RankInputException($"Weight \"{key}\" is listed twice.");
            var label = RequiredString(item, "label");
            if (!item.TryGetProperty("weight", out var weightEl) || weightEl.ValueKind != JsonValueKind.Number)
                throw new RankInputException($"Weight \"{key}\" needs a number.");
            var weight = weightEl.GetDecimal();
            if (weight != decimal.Truncate(weight) || weight < 0 || weight > 100)
                throw new RankInputException($"Weight \"{key}\" must be a whole number from 0 to 100.");
            weights.Add(new CriterionWeight(key, label, (int)weight));
        }
        if (weights.Count == 0) throw new RankInputException("The score input needs at least one weight.");
        return weights;
    }

    static IReadOnlyList<CriterionScore> ReadCriteria(JsonElement array, IReadOnlyList<CriterionWeight> weights)
    {
        var byKey = new Dictionary<string, CriterionScore>(StringComparer.Ordinal);
        foreach (var item in array.EnumerateArray())
        {
            var key = RequiredString(item, "key");
            if (byKey.ContainsKey(key)) throw new RankInputException($"Criterion \"{key}\" is listed twice.");
            ScoreBand? band = null;
            if (!item.TryGetProperty("band", out var bandEl))
                throw new RankInputException($"Criterion \"{key}\" needs a band, or null when there is no band.");
            if (bandEl.ValueKind == JsonValueKind.String)
                band = ScoreBand.Parse(bandEl.GetString() ?? "");
            else if (bandEl.ValueKind != JsonValueKind.Null)
                throw new RankInputException($"Criterion \"{key}\" band must be a string or null.");
            var pending = RequiredBool(item, "pendingReview");
            byKey.Add(key, new CriterionScore(key, band, pending));
        }

        var ordered = new List<CriterionScore>();
        foreach (var weight in weights)
        {
            if (!byKey.TryGetValue(weight.Key, out var score))
                throw new RankInputException($"Weight \"{weight.Key}\" has no criterion band.");
            ordered.Add(score);
        }
        foreach (var key in byKey.Keys)
        {
            if (weights.All(w => w.Key != key))
                throw new RankInputException($"Criterion \"{key}\" has no weight.");
        }
        return ordered;
    }

    public static DraftRange ComputeRange(IReadOnlyList<CriterionWeight> weights, IReadOnlyList<CriterionScore> criteria)
    {
        decimal low = 0, high = 0;
        var missing = new List<string>();
        foreach (var weight in weights)
        {
            var band = criteria.First(c => c.Key == weight.Key).Band;
            if (band is null)
            {
                high += weight.Weight;
                missing.Add(weight.Key);
                continue;
            }
            low += band.Low * weight.Weight / 100m;
            high += band.High * weight.Weight / 100m;
        }
        return new DraftRange(Round1(low), Round1(high), missing);
    }

    static decimal Round1(decimal value) => decimal.Round(value, 1, MidpointRounding.AwayFromZero);

    IEnumerable<decimal> AllowedNumbers()
    {
        if (NumberText.TryParse(MethodVersion, out var version)) yield return version;
        foreach (var weight in Weights) yield return weight.Weight;
        foreach (var score in Criteria)
        {
            if (score.Band is not { } band) continue;
            yield return band.Low;
            yield return band.High;
        }
        // The draft range is fixed by the bands and the weights. Same arithmetic as the site.
        yield return Range.Low;
        yield return Range.High;
    }

    StoredInput ToDto() => new()
    {
        Slug = Slug,
        Title = Title,
        MethodVersion = MethodVersion,
        MethodStatus = MethodStatus,
        ScoreStatus = ScoreStatus,
        Confirmed = Confirmed,
        Final = Final,
        Weights = Weights.Select(w => new WeightDto { Key = w.Key, Label = w.Label, Weight = w.Weight }).ToList(),
        Criteria = Criteria.Select(c => new CriterionDto
        {
            Key = c.Key,
            Band = c.Band?.Text,
            PendingReview = c.PendingReview,
        }).ToList(),
    };

    static string RequiredString(JsonElement el, string name)
    {
        if (!el.TryGetProperty(name, out var property) || property.ValueKind != JsonValueKind.String)
            throw new RankInputException($"The score input needs a string \"{name}\".");
        var value = property.GetString()?.Trim();
        if (string.IsNullOrEmpty(value))
            throw new RankInputException($"The score input needs a string \"{name}\".");
        return value;
    }

    static bool RequiredBool(JsonElement el, string name)
    {
        if (!el.TryGetProperty(name, out var property)
            || (property.ValueKind != JsonValueKind.True && property.ValueKind != JsonValueKind.False))
            throw new RankInputException($"The score input needs true or false for \"{name}\".");
        return property.GetBoolean();
    }

    static JsonElement RequiredArray(JsonElement el, string name)
    {
        if (!el.TryGetProperty(name, out var property) || property.ValueKind != JsonValueKind.Array)
            throw new RankInputException($"The score input needs a list \"{name}\".");
        return property;
    }

    static readonly System.Text.RegularExpressions.Regex VersionPattern = new(
        @"^\d+\.\d+$",
        System.Text.RegularExpressions.RegexOptions.CultureInvariant | System.Text.RegularExpressions.RegexOptions.Compiled);

    static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.Never,
    };

    sealed class StoredInput
    {
        public string Slug { get; set; } = "";
        public string Title { get; set; } = "";
        public string MethodVersion { get; set; } = "";
        public string MethodStatus { get; set; } = "";
        public string ScoreStatus { get; set; } = "";
        public bool Confirmed { get; set; }
        public bool Final { get; set; }
        public List<WeightDto> Weights { get; set; } = new();
        public List<CriterionDto> Criteria { get; set; } = new();
    }

    sealed class WeightDto
    {
        public string Key { get; set; } = "";
        public string Label { get; set; } = "";
        public int Weight { get; set; }
    }

    sealed class CriterionDto
    {
        public string Key { get; set; } = "";
        public string? Band { get; set; }
        public bool PendingReview { get; set; }
    }
}
