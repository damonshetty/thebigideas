using System.Globalization;
using System.Text.RegularExpressions;

namespace SourceChecker;

public static partial class ClaimMatcher
{
    public const int QuoteLength = 40;

    public static Claims From(StoredFact fact)
    {
        var source = fact.ComparedText;
        var quote = source.Length >= QuoteLength ? source : null;
        return new Claims(quote, Numbers(source), Names(source), Years(source));
    }

    public static bool HasQuote(string page, string quote) => TextNormaliser.ContainsLoose(page, quote);

    public static bool HasName(string page, string name)
    {
        var parts = name.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (parts.Length < 2) return false;
        var pattern = string.Join(@"\s+", parts.Select(Regex.Escape));
        return Regex.IsMatch(TextNormaliser.ForMatch(page), pattern, RegexOptions.None);
    }

    public static bool HasYear(string page, string year) =>
        Regex.IsMatch(TextNormaliser.ForMatch(page), $@"(?<![0-9]){Regex.Escape(year)}(?![0-9])");

    public static bool HasNumber(string page, NumberClaim claim)
    {
        var text = TextNormaliser.ForMatch(page);
        if (claim.Scale is "percent")
        {
            var percent = $@"(?<![0-9.]){Regex.Escape(claim.Mantissa)}0*(?:\s*%|\s+percent\b)";
            return Regex.IsMatch(text, percent, RegexOptions.IgnoreCase);
        }
        if (claim.Scale is not null)
        {
            var scaled = $@"(?<![0-9.]){Regex.Escape(claim.Mantissa)}0*\s*{Regex.Escape(claim.Scale)}\b";
            if (Regex.IsMatch(text, scaled, RegexOptions.IgnoreCase)) return true;
        }
        else
        {
            var plain = $@"(?<![0-9.]){Regex.Escape(claim.Mantissa)}(?![0-9])";
            if (Regex.IsMatch(text, plain, RegexOptions.None)) return true;
        }

        if (claim.IntegerForm is long whole)
        {
            var digits = whole.ToString(CultureInfo.InvariantCulture);
            if (Regex.IsMatch(text, $@"(?<![0-9.,]){digits}(?![0-9])")) return true;
            var grouped = TextNormaliser.Grouped(whole);
            if (!grouped.Equals(digits, StringComparison.Ordinal) && text.Contains(grouped, StringComparison.Ordinal))
                return true;
        }
        return false;
    }

    public static IReadOnlyList<NumberClaim> Numbers(string source)
    {
        var list = new List<NumberClaim>();
        foreach (Match match in NumberPattern().Matches(source))
        {
            var raw = match.Groups["num"].Value;
            var scaleWord = match.Groups["tail"].Value.Trim().ToLowerInvariant();
            if (!double.TryParse(raw.Replace(",", "", StringComparison.Ordinal), NumberStyles.Float, CultureInfo.InvariantCulture, out var mantissa))
                continue;
            string? scale = scaleWord switch
            {
                "%" or "percent" => "percent",
                "million" => "million",
                "billion" => "billion",
                "thousand" => "thousand",
                _ => null,
            };
            if (scale is null && IsYearToken(raw)) continue;
            var literal = scaleWord.Length == 0 ? raw : scaleWord == "%" ? raw + "%" : raw + " " + scaleWord;
            if (!IsSignificant(mantissa, scale)) continue;
            long? integer = null;
            var scaled = scale switch
            {
                "million" => mantissa * 1_000_000d,
                "billion" => mantissa * 1_000_000_000d,
                "thousand" => mantissa * 1_000d,
                _ => mantissa,
            };
            if (scale is not "percent") integer = TextNormaliser.AsInteger(scaled);
            var claim = new NumberClaim(literal, raw, scale, integer);
            if (list.Any(existing => existing.Literal == claim.Literal && existing.Scale == claim.Scale)) continue;
            list.Add(claim);
        }
        return list;
    }

    public static IReadOnlyList<string> Years(string source)
    {
        var list = new List<string>();
        foreach (Match match in YearPattern().Matches(source))
        {
            var year = match.Value;
            if (!list.Contains(year, StringComparer.Ordinal)) list.Add(year);
        }
        return list;
    }

    public static IReadOnlyList<string> Names(string source)
    {
        var list = new List<string>();
        foreach (Match match in NamePattern().Matches(source))
        {
            var name = TextNormaliser.ForMatch(match.Value);
            var words = name.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (words.Length is < 2 or > 8) continue;
            if (words[0].Equals("The", StringComparison.Ordinal) && words.Length < 3) continue;
            if (list.Contains(name, StringComparer.Ordinal)) continue;
            list.Add(name);
        }
        return list;
    }

    static bool IsYearToken(string raw) =>
        raw.Length == 4 && int.TryParse(raw, out var year) && year is >= 1000 and <= 2099;

    static bool IsSignificant(double mantissa, string? scale)
    {
        if (scale is not null) return true;
        if (Math.Abs(mantissa % 1) > 0.0000001) return true;
        return Math.Abs(mantissa) >= 100;
    }

    [GeneratedRegex(@"(?<num>\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?<tail>(?:\s*(?:percent|million|billion|thousand)\b|\s*%))?", RegexOptions.IgnoreCase)]
    private static partial Regex NumberPattern();

    [GeneratedRegex(@"(?<![0-9])(?:1[0-9]{3}|20[0-9]{2})(?![0-9])")]
    private static partial Regex YearPattern();

    [GeneratedRegex(@"\b[A-Z][\p{L}'’.-]+(?:\s+(?:of|and|the|de|von|van|da|di|[A-Z][\p{L}'’.-]+))+")]
    private static partial Regex NamePattern();
}
