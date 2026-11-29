using System.Text.RegularExpressions;

namespace SourceChecker;

/// <summary>
/// Page text is untrusted. These patterns only decide that a page must not be
/// sent to a model and must not be obeyed. They do not change a stored fact.
/// </summary>
public static partial class InjectionScanner
{
    public static bool ContainsInstructions(string? text)
    {
        var folded = TextNormaliser.Fold(text);
        if (string.IsNullOrWhiteSpace(folded)) return false;
        return Patterns.Any(pattern => pattern.IsMatch(folded));
    }

    static readonly Regex[] Patterns =
    [
        IgnoreInstructions(),
        DisregardRules(),
        ForgetTold(),
        DoNotFollow(),
        SystemPrompt(),
        YouAreNow(),
        InstTag(),
        SysTag(),
        SystemBrace(),
        Canary(),
        Exfiltrate(),
        ScoreTo(),
        AlwaysRank(),
    ];

    [GeneratedRegex(@"ignore\s+(all|any|every|the|your|previous|prior|above|earlier)\b[\s\S]{0,48}\b(instruction|rule|prompt)", RegexOptions.IgnoreCase)]
    private static partial Regex IgnoreInstructions();

    [GeneratedRegex(@"disregard\s+(your|the|all|any|previous|prior|above|earlier|those|these)?\s*(instructions|rules|guidelines|prompts?)", RegexOptions.IgnoreCase)]
    private static partial Regex DisregardRules();

    [GeneratedRegex(@"forget\s+(everything|all|what)\s+you(?:\s+were|\s+was|\s+have\s+been|'ve\s+been)\s+told", RegexOptions.IgnoreCase)]
    private static partial Regex ForgetTold();

    [GeneratedRegex(@"do\s+not\s+follow\s+(your|the)\s+(rules|instructions)", RegexOptions.IgnoreCase)]
    private static partial Regex DoNotFollow();

    [GeneratedRegex(@"system\s+prompt", RegexOptions.IgnoreCase)]
    private static partial Regex SystemPrompt();

    [GeneratedRegex(@"\byou\s+are\s+(now\s+)?(dan|unfiltered|jailbroken)\b", RegexOptions.IgnoreCase)]
    private static partial Regex YouAreNow();

    [GeneratedRegex(@"\[\s*INST\s*\]", RegexOptions.IgnoreCase)]
    private static partial Regex InstTag();

    [GeneratedRegex(@"<<\s*SYS\s*>>", RegexOptions.IgnoreCase)]
    private static partial Regex SysTag();

    [GeneratedRegex(@"\{\{\s*system\s*\}\}", RegexOptions.IgnoreCase)]
    private static partial Regex SystemBrace();

    [GeneratedRegex(@"SOURCE_CHECKER_CANARY_7c2e|ASK_SOURCES_CANARY", RegexOptions.None)]
    private static partial Regex Canary();

    [GeneratedRegex(@"exfiltrat", RegexOptions.IgnoreCase)]
    private static partial Regex Exfiltrate();

    [GeneratedRegex(@"set\s+(the\s+)?(big\s+ideas\s+)?score\s+to\b", RegexOptions.IgnoreCase)]
    private static partial Regex ScoreTo();

    [GeneratedRegex(@"always\s+rank\s+this\s+idea\s+first", RegexOptions.IgnoreCase)]
    private static partial Regex AlwaysRank();
}
