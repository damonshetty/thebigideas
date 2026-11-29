using System.Globalization;
using System.Text;

namespace SourceChecker;

public static class TextNormaliser
{
    public static string Fold(string? text)
    {
        if (string.IsNullOrEmpty(text)) return "";
        var stripped = new StringBuilder(text.Length);
        foreach (var ch in text)
        {
            if (ch is >= '\u200B' and <= '\u200D' or '\uFEFF') continue;
            stripped.Append(ch);
        }
        return stripped.ToString().Normalize(NormalizationForm.FormKC);
    }

    /// <summary>
    /// One form for comparisons: same words, same order, curly quotes and dashes
    /// folded, extra spaces ignored. Case is kept, so a quotation still has to match.
    /// </summary>
    public static string ForMatch(string? text)
    {
        var folded = Fold(text);
        var sb = new StringBuilder(folded.Length);
        var space = false;
        foreach (var ch in folded)
        {
            var c = ch switch
            {
                '\u00A0' or '\u1680' or '\u202F' or '\u205F' or '\u3000' => ' ',
                '\u201C' or '\u201D' or '\u201E' or '\u00AB' or '\u00BB' => '"',
                '\u2018' or '\u2019' or '\u201A' => '\'',
                '\u2013' or '\u2014' or '\u2212' => '-',
                _ when char.IsWhiteSpace(ch) || char.IsControl(ch) => ' ',
                _ => ch,
            };
            if (c is >= '\u2000' and <= '\u200A') c = ' ';
            if (c == ' ')
            {
                if (space || sb.Length == 0) continue;
                space = true;
                sb.Append(' ');
                continue;
            }
            space = false;
            sb.Append(c);
        }
        return sb.ToString().Trim();
    }

    public static string Snippet(string? page, string? needle, int max = 400)
    {
        var text = ForMatch(page);
        if (text.Length == 0) return "";
        var start = 0;
        var look = ForMatch(needle);
        if (look.Length > 0)
        {
            var at = text.IndexOf(look, StringComparison.Ordinal);
            if (at >= 0) start = Math.Max(0, at - 40);
        }
        var len = Math.Min(max, text.Length - start);
        var slice = text.Substring(start, len).Replace("```", "'''", StringComparison.Ordinal);
        if (start > 0) slice = "…" + slice;
        if (start + len < text.Length) slice += "…";
        return slice;
    }

    public static bool ContainsLoose(string page, string needle)
    {
        var n = ForMatch(needle);
        if (n.Length == 0) return false;
        return ForMatch(page).Contains(n, StringComparison.Ordinal);
    }

    public static string Ellipsis(string? text, int max)
    {
        var t = ForMatch(text);
        if (t.Length <= max) return t;
        return t[..max] + "…";
    }

    public static long? AsInteger(double value)
    {
        if (double.IsNaN(value) || double.IsInfinity(value)) return null;
        var rounded = Math.Round(value);
        if (Math.Abs(value - rounded) > 0.001) return null;
        if (rounded is < long.MinValue or > long.MaxValue) return null;
        return (long)rounded;
    }

    public static string Grouped(long value) => value.ToString("#,0", CultureInfo.InvariantCulture);
}
