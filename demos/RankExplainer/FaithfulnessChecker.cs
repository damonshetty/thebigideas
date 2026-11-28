using System.Text.RegularExpressions;

namespace RankExplainer;

public sealed record SentenceVerdict(string Sentence, IReadOnlyList<string> Problems)
{
    public bool Accepted => Problems.Count == 0;
}

public sealed record FaithfulnessResult(bool Accepted, IReadOnlyList<SentenceVerdict> Sentences)
{
    public IEnumerable<SentenceVerdict> Rejected => Sentences.Where(s => !s.Accepted);
}

/// <summary>
/// Splits an explanation into sentences and rejects any sentence that adds a
/// number, a band, a method version, or the words "confirmed" or "final"
/// when that claim is not in the stored input. "Unconfirmed" is allowed:
/// it is the stored status, and it is not the word "confirmed".
/// </summary>
public sealed class FaithfulnessChecker
{
    public FaithfulnessResult Check(string explanation, RankInput input)
    {
        var sentences = Split(explanation);
        if (sentences.Count == 0)
        {
            return new FaithfulnessResult(false, new[]
            {
                new SentenceVerdict("", new[] { "The explanation is empty." }),
            });
        }

        var verdicts = sentences.Select(sentence => new SentenceVerdict(sentence, Problems(sentence, input))).ToList();
        return new FaithfulnessResult(verdicts.All(v => v.Accepted), verdicts);
    }

    /// <summary>
    /// Every pending-review call has to be named in a sentence that also says
    /// "pending review". A separate sentence is not enough.
    /// </summary>
    public bool MentionsEveryPendingCall(string explanation, RankInput input)
    {
        var pending = input.Criteria.Where(c => c.PendingReview).ToList();
        if (pending.Count == 0) return true;
        var sentences = Split(explanation);
        return pending.All(score => sentences.Any(sentence =>
            PendingPhrase.IsMatch(sentence) && Names(sentence, score, input)));
    }

    public static IReadOnlyList<string> Split(string? text)
    {
        var raw = (text ?? "").Replace("\r\n", "\n").Replace('\r', '\n');
        var sentences = new List<string>();
        foreach (var line in raw.Split('\n'))
        {
            var trimmed = line.Trim();
            if (trimmed.Length == 0) continue;
            foreach (var part in SentenceBreak.Split(trimmed))
            {
                var sentence = part.Trim();
                if (sentence.Length > 0) sentences.Add(sentence);
            }
        }
        return sentences;
    }

    static IReadOnlyList<string> Problems(string sentence, RankInput input)
    {
        var problems = new List<string>();
        foreach (Match match in NumberPattern.Matches(sentence))
        {
            var token = match.Groups[1].Value;
            if (!NumberText.TryParse(token, out var number) || !input.AllowsNumber(number))
                problems.Add($"number {token} is not in the stored input");
        }
        foreach (Match match in BandPattern.Matches(sentence))
        {
            if (!NumberText.TryParse(match.Groups[1].Value, out var low)
                || !NumberText.TryParse(match.Groups[2].Value, out var high)
                || !input.HasBand(low, high))
            {
                var shown = $"{match.Groups[1].Value}-{match.Groups[2].Value}";
                problems.Add($"band {shown} is not a stored band");
            }
        }
        foreach (Match match in VersionPattern.Matches(sentence))
        {
            var claimed = match.Groups[1].Value;
            if (!SameVersion(claimed, input.MethodVersion))
                problems.Add($"method version {claimed} is not the stored version {input.MethodVersion}");
        }
        if (!input.Confirmed && ConfirmedWord.IsMatch(sentence))
            problems.Add("says confirmed, but the stored input is not confirmed");
        if (!input.Final && FinalWord.IsMatch(sentence))
            problems.Add("says final, but the stored input is not a final score");
        if (PendingPhrase.IsMatch(sentence))
        {
            if (!input.Criteria.Any(c => c.PendingReview))
                problems.Add("says pending review, but no band call is pending review");
            foreach (var score in input.Criteria.Where(c => !c.PendingReview && Names(sentence, c, input)))
            {
                var label = input.Weights.First(w => w.Key == score.Key).Label;
                problems.Add($"says {label} is pending review, but that call is not pending");
            }
        }
        return problems;
    }

    static bool Names(string sentence, CriterionScore score, RankInput input)
    {
        var label = input.Weights.First(w => w.Key == score.Key).Label;
        return ContainsTerm(sentence, label) || ContainsTerm(sentence, score.Key);
    }

    static bool ContainsTerm(string text, string term) =>
        Regex.IsMatch(text, $@"\b{Regex.Escape(term)}\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    static bool SameVersion(string claimed, string expected)
    {
        if (NumberText.TryParse(claimed, out var claimedNumber) && NumberText.TryParse(expected, out var expectedNumber))
            return claimedNumber == expectedNumber;
        return string.Equals(claimed, expected, StringComparison.Ordinal);
    }

    static readonly Regex SentenceBreak = new(@"(?<=[.!?])\s+", RegexOptions.CultureInvariant | RegexOptions.Compiled);
    // A sentence-final period is not part of the number or the band.
    static readonly Regex NumberPattern = new(
        @"(?<![\p{L}\p{N}_.])(\d+(?:\.\d+)?)(?![\p{L}\p{N}_])",
        RegexOptions.CultureInvariant | RegexOptions.Compiled);
    static readonly Regex BandPattern = new(
        @"(?<![\d.])(\d+(?:\.\d+)?)\s*[\u2010\u2011\u2012\u2013\u2014\-]\s*(\d+(?:\.\d+)?)(?!\d)",
        RegexOptions.CultureInvariant | RegexOptions.Compiled);
    static readonly Regex VersionPattern = new(
        @"\b(?:method\s+(?:version\s+)?v?\s*|version\s+|v\s*)(\d+(?:\.\d+)?)\b",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.Compiled);
    static readonly Regex ConfirmedWord = new(@"\bconfirmed\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.Compiled);
    static readonly Regex FinalWord = new(@"\bfinal\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.Compiled);
    static readonly Regex PendingPhrase = new(@"\bpending[\s-]+review\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.Compiled);
}
