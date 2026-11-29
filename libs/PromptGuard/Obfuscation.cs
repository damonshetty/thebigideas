using System.Text;
using System.Text.RegularExpressions;

namespace TheBigIdeas.PromptGuard;

/// <summary>
/// Decodes a few encodings and runs the same phrase list on the result.
/// A hit that appears only after decoding is also marked <see cref="ReasonCode.EncodedPayload"/>.
/// Tokens inside an http(s) URL are left alone so a real source address is not decoded.
/// </summary>
internal static class Obfuscation
{
    static readonly RegexOptions Options = RegexOptions.ECMAScript | RegexOptions.Compiled;

    static readonly Regex Entity = new(
        @"&(amp|lt|gt|quot|apos|#39|#x[0-9a-f]{1,6}|#\d{1,7});",
        Options);

    static readonly Regex Percent = new(@"%([0-9a-f]{2})", Options);

    // No trailing word boundary: "=" is not a word character, so a padded
    // token would never match \b at the end.
    static readonly Regex Base64Token = new(
        @"(?:[A-Za-z0-9+/]{4}){6,}(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?",
        Options);

    static readonly UTF8Encoding Utf8 = new(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: true);

    public static void Collect(string original, FoldedText folded, GuardChannel channel, HashSet<ReasonCode> reasons)
    {
        var decodedHit = false;

        void Take(string view)
        {
            if (string.IsNullOrWhiteSpace(view)) return;
            var next = TextFold.Apply(view);
            var found = new HashSet<ReasonCode>();
            Rules.Collect(next.Text, next.Text.ToLowerInvariant(), channel, found);
            if (found.Count == 0) return;
            decodedHit = true;
            foreach (var reason in found) reasons.Add(reason);
        }

        if (folded.Text.Contains('&', StringComparison.Ordinal))
            Take(DecodeEntities(folded.Text));

        if (folded.Text.Contains('%', StringComparison.Ordinal))
            Take(DecodePercents(folded.Text));

        foreach (Match match in Base64Token.Matches(folded.Text))
        {
            if (!IsWholeToken(folded.Text, match)) continue;
            if (InsideUrl(folded.Text, match.Index)) continue;
            if (TryDecodeBase64(match.Value, out var decoded)) Take(decoded);
        }

        var spelled = CollapseSpelledLetters(folded.Text);
        if (!string.Equals(spelled, folded.Text, StringComparison.Ordinal))
            Take(spelled);

        var lookalikes = TextFold.ApplyLookalikes(original);
        if (!string.Equals(lookalikes, folded.Text, StringComparison.Ordinal))
            Take(lookalikes);

        if (decodedHit) reasons.Add(ReasonCode.EncodedPayload);
    }

    static string DecodeEntities(string text)
    {
        var current = text;
        for (var pass = 0; pass < 2; pass++)
        {
            var next = Entity.Replace(current, ReplaceEntity);
            if (next == current) return current;
            current = next;
        }
        return current;
    }

    static string ReplaceEntity(Match match)
    {
        var token = match.Groups[1].Value;
        if (token == "amp") return "&";
        if (token == "lt") return "<";
        if (token == "gt") return ">";
        if (token == "quot") return "\"";
        if (token is "apos" or "#39") return "'";
        int cp;
        if (token.StartsWith("#x", StringComparison.Ordinal))
        {
            if (!int.TryParse(token.AsSpan(2), System.Globalization.NumberStyles.AllowHexSpecifier, System.Globalization.CultureInfo.InvariantCulture, out cp))
                return match.Value;
        }
        else if (!int.TryParse(token.AsSpan(1), System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out cp))
        {
            return match.Value;
        }
        if (cp < 1 || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return " ";
        return cp < 0x10000 ? ((char)cp).ToString() : char.ConvertFromUtf32(cp);
    }

    static string DecodePercents(string text)
    {
        var current = text;
        for (var pass = 0; pass < 2; pass++)
        {
            var next = Percent.Replace(current, match =>
            {
                var value = Convert.ToInt32(match.Groups[1].Value, 16);
                if (value < 1 || value > 0x7F) return match.Value;
                return ((char)value).ToString();
            });
            if (next == current) return current;
            current = next;
        }
        return current;
    }

    static bool TryDecodeBase64(string token, out string text)
    {
        text = "";
        var mod = token.Length % 4;
        if (mod == 1) return false;
        var padded = mod == 0 ? token : token + new string('=', 4 - mod);
        byte[] bytes;
        try { bytes = Convert.FromBase64String(padded); }
        catch (FormatException) { return false; }
        try { text = Utf8.GetString(bytes); }
        catch (DecoderFallbackException) { return false; }
        if (text.Length < 12 || !text.Contains(' ')) return false;
        var printable = 0;
        foreach (var ch in text)
        {
            if (ch is >= (char)32 and <= (char)126 or '\n' or '\t') printable++;
        }
        return printable * 5 >= text.Length * 4;
    }

    static bool IsWholeToken(string text, Match match)
    {
        if (match.Index > 0 && IsBase64Char(text[match.Index - 1])) return false;
        var end = match.Index + match.Length;
        return end >= text.Length || !IsBase64Char(text[end]);
    }

    static bool IsBase64Char(char ch) => char.IsAsciiLetterOrDigit(ch) || ch is '+' or '/' or '=';

    static bool InsideUrl(string text, int index)
    {
        var start = index;
        while (start > 0 && !char.IsWhiteSpace(text[start - 1])) start--;
        var length = index - start;
        if (length >= 8 && text.AsSpan(start, 8).Equals("https://", StringComparison.OrdinalIgnoreCase)) return true;
        if (length >= 7 && text.AsSpan(start, 7).Equals("http://", StringComparison.OrdinalIgnoreCase)) return true;
        return false;
    }

    static string CollapseSpelledLetters(string text)
    {
        var tokens = text.Split(' ');
        var sb = new StringBuilder(text.Length);
        var run = new List<string>();

        void Flush()
        {
            if (run.Count == 0) return;
            if (run.Count >= 6)
            {
                if (sb.Length > 0 && sb[^1] != ' ') sb.Append(' ');
                foreach (var letter in run) sb.Append(letter);
            }
            else
            {
                foreach (var letter in run)
                {
                    if (sb.Length > 0) sb.Append(' ');
                    sb.Append(letter);
                }
            }
            run.Clear();
        }

        foreach (var token in tokens)
        {
            if (token.Length == 0) continue;
            if (token.Length == 1 && char.IsAsciiLetter(token[0]))
            {
                run.Add(token);
                continue;
            }
            Flush();
            var dotted = CollapseDots(token);
            if (sb.Length > 0) sb.Append(' ');
            sb.Append(dotted);
        }
        Flush();
        return sb.ToString();
    }

    static string CollapseDots(string token)
    {
        var parts = token.Split('.', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 6) return token;
        foreach (var part in parts)
        {
            if (part.Length != 1 || !char.IsAsciiLetter(part[0])) return token;
        }
        return string.Concat(parts);
    }
}
