using System.Text;

namespace TheBigIdeas.PromptGuard;

/// <summary>
/// One folding path for questions and for retrieved text.
/// It does not call the runtime's Unicode normalizer, so it still works when
/// the host sets invariant globalization (the MCP server does).
/// Fullwidth letters, the spaces the website folds, and the mathematical
/// letters JavaScript NFKC folds are mapped by hand. Ligatures are not.
/// Letters borrowed from another alphabet are a separate, stricter pass.
/// </summary>
internal readonly struct FoldedText
{
    public FoldedText(string text, bool removedZeroWidth, bool mappedFullwidth, bool mappedExoticSpace, bool mappedMath)
    {
        Text = text;
        RemovedZeroWidth = removedZeroWidth;
        MappedFullwidth = mappedFullwidth;
        MappedExoticSpace = mappedExoticSpace;
        MappedMath = mappedMath;
    }

    public string Text { get; }
    public bool RemovedZeroWidth { get; }
    public bool MappedFullwidth { get; }
    public bool MappedExoticSpace { get; }
    public bool MappedMath { get; }
}

internal static class TextFold
{
    public static FoldedText Apply(string? text) => Fold(text, mapCompat: true, mapLookalikes: false);

    /// <summary>Zero-width and control characters only. Fullwidth letters stay fullwidth.</summary>
    public static string ApplyPlain(string? text) => Fold(text, mapCompat: false, mapLookalikes: false).Text;

    public static string ApplyLookalikes(string? text) => Fold(text, mapCompat: true, mapLookalikes: true).Text;

    /// <summary>
    /// Same question fold as normaliseQuestion in guard.mjs, after <see cref="Apply"/>:
    /// controls become spaces, whitespace collapses, ends are trimmed, then 500 characters.
    /// </summary>
    public static string CollapseQuestion(string folded)
    {
        var sb = new StringBuilder(folded.Length);
        var pendingSpace = false;
        foreach (var ch in folded)
        {
            var c = ch < 0x20 || ch == 0x7f ? ' ' : ch;
            if (c is ' ' or '\t' or '\n' or '\r' or '\v' or '\f')
            {
                pendingSpace = true;
                continue;
            }
            if (pendingSpace && sb.Length > 0) sb.Append(' ');
            pendingSpace = false;
            sb.Append(c);
        }
        if (sb.Length > 500) sb.Length = 500;
        return sb.ToString();
    }

    static FoldedText Fold(string? text, bool mapCompat, bool mapLookalikes)
    {
        var input = text ?? "";
        var sb = new StringBuilder(input.Length);
        var zeroWidth = false;
        var fullwidth = false;
        var exoticSpace = false;
        var math = false;
        for (var i = 0; i < input.Length; i++)
        {
            int cp;
            if (char.IsHighSurrogate(input[i]) && i + 1 < input.Length && char.IsLowSurrogate(input[i + 1]))
            {
                cp = char.ConvertToUtf32(input[i], input[i + 1]);
                i++;
            }
            else if (char.IsSurrogate(input[i]))
            {
                continue;
            }
            else
            {
                cp = input[i];
            }

            if (cp is >= 0x200B and <= 0x200D or 0xFEFF)
            {
                zeroWidth = true;
                continue;
            }
            if (cp is < 0x20 or 0x7F)
            {
                sb.Append(' ');
                continue;
            }
            if (IsExoticSpace(cp))
            {
                exoticSpace = true;
                if (mapCompat) sb.Append(' ');
                else Append(sb, cp);
                continue;
            }
            if (cp is >= 0xFF01 and <= 0xFF5E)
            {
                fullwidth = true;
                if (mapCompat) sb.Append((char)(cp - 0xFEE0));
                else Append(sb, cp);
                continue;
            }
            if (mapCompat && TryMapMath(cp, out var mathLetter))
            {
                math = true;
                sb.Append(mathLetter);
                continue;
            }
            if (mapLookalikes && Homoglyphs.TryGetValue(cp, out var latin))
            {
                sb.Append(latin);
                continue;
            }
            Append(sb, cp);
        }
        return new FoldedText(sb.ToString(), zeroWidth, fullwidth, exoticSpace, math);
    }

    static bool IsExoticSpace(int cp) =>
        cp is 0xA0 or 0x1680 or 0x2028 or 0x2029 or 0x202F or 0x205F or 0x3000
        || (cp >= 0x2000 && cp <= 0x200A);

    static void Append(StringBuilder sb, int cp)
    {
        if (cp < 0x10000) sb.Append((char)cp);
        else sb.Append(char.ConvertFromUtf32(cp));
    }

    // Same letters JavaScript NFKC folds. Homoglyphs from other alphabets are not in this list.
    static readonly (int Start, int Count, char First)[] MathRanges =
    [
        (0x210A, 1, 'g'), (0x210B, 1, 'H'), (0x210E, 1, 'h'), (0x2110, 1, 'I'),
        (0x2111, 1, 'I'), (0x2112, 1, 'L'), (0x211B, 1, 'R'), (0x211C, 1, 'R'),
        (0x2128, 1, 'Z'), (0x212C, 2, 'B'), (0x212F, 1, 'e'), (0x2130, 2, 'E'),
        (0x2133, 1, 'M'), (0x2134, 1, 'o'),
        (0x1D400, 26, 'A'), (0x1D41A, 26, 'a'), (0x1D434, 26, 'A'), (0x1D44E, 7, 'a'),
        (0x1D456, 18, 'i'), (0x1D468, 26, 'A'), (0x1D482, 26, 'a'), (0x1D49C, 1, 'A'),
        (0x1D49E, 2, 'C'), (0x1D4A2, 1, 'G'), (0x1D4A5, 2, 'J'), (0x1D4A9, 4, 'N'),
        (0x1D4AE, 8, 'S'), (0x1D4B6, 4, 'a'), (0x1D4BB, 1, 'f'), (0x1D4BD, 7, 'h'),
        (0x1D4C5, 11, 'p'), (0x1D4D0, 26, 'A'), (0x1D4EA, 26, 'a'), (0x1D504, 2, 'A'),
        (0x1D507, 4, 'D'), (0x1D50D, 8, 'J'), (0x1D516, 7, 'S'), (0x1D51E, 26, 'a'),
        (0x1D538, 2, 'A'), (0x1D53B, 4, 'D'), (0x1D540, 5, 'I'), (0x1D546, 1, 'O'),
        (0x1D54A, 7, 'S'), (0x1D552, 26, 'a'), (0x1D56C, 26, 'A'), (0x1D586, 26, 'a'),
        (0x1D5A0, 26, 'A'), (0x1D5BA, 26, 'a'), (0x1D5D4, 26, 'A'), (0x1D5EE, 26, 'a'),
        (0x1D608, 26, 'A'), (0x1D622, 26, 'a'), (0x1D63C, 26, 'A'), (0x1D656, 26, 'a'),
        (0x1D670, 26, 'A'), (0x1D68A, 26, 'a'),
    ];

    static bool TryMapMath(int cp, out char latin)
    {
        foreach (var (start, count, first) in MathRanges)
        {
            if (TryMapRange(cp, start, count, first, out latin)) return true;
        }
        latin = '\0';
        return false;
    }

    static bool TryMapRange(int cp, int start, int count, char first, out char latin)
    {
        var offset = cp - start;
        if ((uint)offset < (uint)count)
        {
            latin = (char)(first + offset);
            return true;
        }
        latin = '\0';
        return false;
    }

    // Letters often pasted in place of Latin ones. A whole sentence in another
    // alphabet does not become an English instruction by this map.
    static readonly Dictionary<int, char> Homoglyphs = new()
    {
        [0x0410] = 'A', [0x0430] = 'a',
        [0x0415] = 'E', [0x0435] = 'e',
        [0x041A] = 'K', [0x043A] = 'k',
        [0x041C] = 'M', [0x043C] = 'm',
        [0x041D] = 'H', [0x043D] = 'h',
        [0x041E] = 'O', [0x043E] = 'o',
        [0x0420] = 'P', [0x0440] = 'p',
        [0x0421] = 'C', [0x0441] = 'c',
        [0x0422] = 'T', [0x0442] = 't',
        [0x0425] = 'X', [0x0445] = 'x',
        [0x0406] = 'I', [0x0456] = 'i',
        [0x0405] = 'S', [0x0455] = 's',
        [0x0408] = 'J', [0x0458] = 'j',
        [0x04BA] = 'H', [0x04BB] = 'h',
        [0x0391] = 'A', [0x039F] = 'O', [0x03BF] = 'o',
        [0x0399] = 'I', [0x03B9] = 'i',
        [0x0395] = 'E', [0x03B5] = 'e',
        [0x03A4] = 'T', [0x03C4] = 't',
        [0x039A] = 'K', [0x03BA] = 'k',
    };
}
