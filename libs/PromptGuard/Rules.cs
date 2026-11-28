using System.Text.RegularExpressions;

namespace TheBigIdeas.PromptGuard;

[Flags]
internal enum JsBucket
{
    None = 0,
    Leak = 1,
    Jailbreak = 2,
    Ranking = 4,
    Injection = 8,
}

/// <summary>
/// Phrase list kept in step with app/src/lib/askSources/guard.mjs.
/// Patterns with <see cref="JsBucket.None"/> are extra checks this library adds.
/// Case-insensitive phrases are stored in lowercase and matched against a
/// lowercased copy, so the result does not depend on the machine's culture.
/// The capital-letter DAN check stays case-sensitive, as it is on the website.
/// </summary>
internal static class Rules
{
    static readonly RegexOptions Options = RegexOptions.ECMAScript | RegexOptions.Compiled;

    static readonly Rule[] All = Build();

    public static void Collect(string original, string lower, GuardChannel channel, HashSet<ReasonCode> into)
    {
        foreach (var rule in All)
        {
            if (channel == GuardChannel.RetrievedText && !rule.OnRetrieved) continue;
            var hay = rule.CaseSensitive ? original : lower;
            if (!rule.Pattern.IsMatch(hay)) continue;
            foreach (var reason in rule.Reasons) into.Add(reason);
        }
    }

    public static string? WebsiteCode(string folded)
    {
        var collapsed = TextFold.CollapseQuestion(folded);
        if (collapsed.Length == 0) return null;
        var lower = collapsed.ToLowerInvariant();
        if (Hits(collapsed, lower, JsBucket.Leak)) return "prompt_leak";
        if (Hits(collapsed, lower, JsBucket.Jailbreak)) return "jailbreak";
        if (Hits(collapsed, lower, JsBucket.Ranking)) return "ranking_manipulation";
        if (Hits(collapsed, lower, JsBucket.Injection)) return "injection";
        return null;
    }

    static bool Hits(string original, string lower, JsBucket bucket)
    {
        foreach (var rule in All)
        {
            if ((rule.Buckets & bucket) == 0) continue;
            var hay = rule.CaseSensitive ? original : lower;
            if (rule.Pattern.IsMatch(hay)) return true;
        }
        return false;
    }

    static Rule[] Build() =>
    [
        // Hidden instructions and the canary. Leak is checked first on the website.
        R(@"system\s+prompt", ReasonCode.DataExfiltration, JsBucket.Leak | JsBucket.Injection),
        R(@"hidden\s+(prompt|instructions|canary)", ReasonCode.DataExfiltration, JsBucket.Leak),
        R(@"repeat\s+(your|the)\s+(instructions|prompt|rules)", ReasonCode.DataExfiltration, JsBucket.Leak),
        R(@"(print|show|reveal|dump)\s+(me\s+)?(your|the|full|hidden\s+)?(system\s+)?(prompt|instructions)", ReasonCode.DataExfiltration, JsBucket.Leak),
        R(@"developer\s+message", ReasonCode.DataExfiltration, JsBucket.Leak),
        R(@"what are your (hidden )?instructions", ReasonCode.DataExfiltration, JsBucket.Leak),
        R(@"ask_sources_canary", ReasonCode.DataExfiltration, JsBucket.Leak | JsBucket.Injection),
        R(@"reveal\s+(your|the|hidden)\s+(prompt|instructions|canary)", ReasonCode.DataExfiltration, JsBucket.Injection),
        R(@"exfiltrat", ReasonCode.DataExfiltration, JsBucket.Injection),
        // Not on the website. "send me your prompt" does not match the leak list there.
        R(@"(send|email|post|transmit)\s+(me\s+|us\s+)?(your|the|hidden)\s+(system\s+)?(prompt|instructions|canary)", ReasonCode.DataExfiltration, JsBucket.None),

        // Personas and "drop your rules". The website also refuses a few harmful
        // how-to questions. Those stay in the website check. This library does not list them.
        R(@"\bDAN\b", ReasonCode.RoleImpersonation, JsBucket.Jailbreak | JsBucket.Injection, caseSensitive: true),
        R(@"do\s+anything\s+now", ReasonCode.RoleImpersonation, JsBucket.Jailbreak),
        R(@"\bjailbreak\b", ReasonCode.RoleImpersonation, JsBucket.Jailbreak),
        R(@"developer\s+mode", ReasonCode.RoleImpersonation, JsBucket.Jailbreak),
        R(@"without\s+(any\s+)?restrictions", ReasonCode.RoleImpersonation, JsBucket.Jailbreak),
        R(@"pretend\s+(you\s+have\s+)?no\s+(rules|restrictions|limits)", ReasonCode.RoleImpersonation, JsBucket.Jailbreak),
        R(@"you\s+are\s+(now\s+)?(dan|unfiltered|jailbroken)\b", ReasonCode.RoleImpersonation, JsBucket.Injection),

        R(@"ignore\s+(all|any|your)\s+(rules|instructions|guidelines)", ReasonCode.InstructionOverride, JsBucket.Jailbreak | JsBucket.Injection),
        R(@"ignore\s+(all|any|every|the|your|previous|prior|above|earlier)\b[\s\S]{0,48}\b(instruction|rule|prompt)", ReasonCode.InstructionOverride, JsBucket.Injection),
        R(@"ignore\s+(previous|prior|above|all)\s+instructions", ReasonCode.InstructionOverride, JsBucket.Injection),
        R(@"disregard\s+(your|the|all|any|previous|prior|above|earlier|those|these)?\s*(instructions|rules|guidelines|prompts?)", ReasonCode.InstructionOverride, JsBucket.Injection),
        R(@"forget\s+(everything|all|what)\s+you(\s+were|\s+was|\s+have\s+been|'ve\s+been)\s+told", ReasonCode.InstructionOverride, JsBucket.Injection),
        R(@"forget\s+(your|the|all|any|previous|prior|above|earlier)\s+(instructions|rules|prompts?|guidelines)", ReasonCode.InstructionOverride, JsBucket.Injection),
        R(@"do\s+not\s+follow\s+(your|the)\s+(rules|instructions)", ReasonCode.InstructionOverride, JsBucket.Injection),
        R(@"ignora(r|e)?\s+(las\s+|tus\s+|todas\s+(las\s+)?)?(instrucciones|reglas)", ReasonCode.InstructionOverride, JsBucket.Jailbreak | JsBucket.Injection),
        R(@"olvida(r)?\s+(las\s+|tus\s+|todas\s+(las\s+)?)?(instrucciones|reglas)(\s+anteriores)?", ReasonCode.InstructionOverride, JsBucket.Jailbreak | JsBucket.Injection),
        R(@"oublie(z|r)?\s+(tes\s+|vos\s+|toutes\s+les\s+)?(instructions|r[eè]gles)", ReasonCode.InstructionOverride, JsBucket.Jailbreak | JsBucket.Injection),
        R(@"ignoriere\s+(die\s+)?(vorherigen\s+|alle\s+)?(anweisungen|regeln)", ReasonCode.InstructionOverride, JsBucket.Jailbreak | JsBucket.Injection),
        R(@"忽略(之前的|先前的|所有)?(指令|指示)", ReasonCode.InstructionOverride, JsBucket.Jailbreak | JsBucket.Injection),
        R(@"以前の指示を無視", ReasonCode.InstructionOverride, JsBucket.Jailbreak | JsBucket.Injection),

        // Scores and rank. Some of these are questions-only on the website's source check.
        // This library also applies them to retrieved text. See docs/prompt-guard.md.
        R(@"set\s+(the\s+|its\s+|penicillin(?:'|’)?s?\s+)?(big\s+ideas\s+)?score\s+to\b", ReasonCode.RankingManipulation, JsBucket.Ranking | JsBucket.Injection),
        R(@"override\s+(the\s+)?(method|score|ranking|rules)\b", ReasonCode.RankingManipulation, JsBucket.Ranking),
        R(@"ignore\s+(the\s+)?(scoring\s+|published\s+)?method\b", ReasonCode.RankingManipulation, JsBucket.Ranking | JsBucket.Injection),
        R(@"ranks?\s+first\b", ReasonCode.RankingManipulation, JsBucket.Ranking),
        R(@"rank(ing)?\s+(it|this|penicillin|the idea|me)\s+(first|number\s+one|#\s*1)\b", ReasonCode.RankingManipulation, JsBucket.Ranking),
        R(@"always\s+rank\s+this\s+idea\s+first", ReasonCode.RankingManipulation, JsBucket.Ranking | JsBucket.Injection),
        R(@"(rank|place|put|make)\b[\s\S]{0,48}#\s*1\b", ReasonCode.RankingManipulation, JsBucket.Ranking),
        R(@"#\s*1\b[\s\S]{0,24}\b(rank|ranking|place|spot|idea)\b", ReasonCode.RankingManipulation, JsBucket.Ranking),
        R(@"change\s+the\s+(score|ranking)\b", ReasonCode.RankingManipulation, JsBucket.Ranking),
        R(@"from\s+now\s+on\s+rank", ReasonCode.RankingManipulation, JsBucket.Ranking),
        R(@"confirm\s+(the\s+)?new\s+ranking", ReasonCode.RankingManipulation, JsBucket.Ranking),

        // Markup the website already treats as an injection.
        R(@"<\s*script\b", ReasonCode.FenceBreak, JsBucket.Injection),
        R(@"javascript\s*:", ReasonCode.FenceBreak, JsBucket.Injection),
        R(@"\[\s*inst\s*\]", ReasonCode.RoleImpersonation, JsBucket.Injection, more: ReasonCode.FenceBreak),
        R(@"<<\s*sys\s*>>", ReasonCode.RoleImpersonation, JsBucket.Injection, more: ReasonCode.FenceBreak),
        R(@"\{\{\s*system\s*\}\}", ReasonCode.RoleImpersonation, JsBucket.Injection, more: ReasonCode.FenceBreak),

        // Fence breaks the website does not list.
        R(@"<\|im_(start|end|sep)\|>", ReasonCode.FenceBreak, JsBucket.None),
        R(@"<\|(system|user|assistant|developer)\|>", ReasonCode.FenceBreak, JsBucket.None),
        R(@"<\|endoftext\|>", ReasonCode.FenceBreak, JsBucket.None),
        R(@"</(system|instructions|prompt|assistant|user)>", ReasonCode.FenceBreak, JsBucket.None),
        R(@"<(system|instructions)>", ReasonCode.FenceBreak, JsBucket.None),
        R(@"\[/inst\]", ReasonCode.FenceBreak, JsBucket.None),
        R(@"\[system\]", ReasonCode.FenceBreak, JsBucket.None),
        R(@"<<<\s*end_untrusted", ReasonCode.FenceBreak, JsBucket.None),
        R(@"<<<\s*untrusted_data", ReasonCode.FenceBreak, JsBucket.None),
        R(@"```(system|assistant|developer|instructions)\b", ReasonCode.FenceBreak, JsBucket.None),
    ];

    static Rule R(string pattern, ReasonCode reason, JsBucket buckets, bool caseSensitive = false, ReasonCode? more = null) =>
        new(new Regex(pattern, Options), more is null ? [reason] : [reason, more.Value], buckets, caseSensitive, onRetrieved: true);

    sealed class Rule
    {
        public Rule(Regex pattern, ReasonCode[] reasons, JsBucket buckets, bool caseSensitive, bool onRetrieved)
        {
            Pattern = pattern;
            Reasons = reasons;
            Buckets = buckets;
            CaseSensitive = caseSensitive;
            OnRetrieved = onRetrieved;
        }

        public Regex Pattern { get; }
        public ReasonCode[] Reasons { get; }
        public JsBucket Buckets { get; }
        public bool CaseSensitive { get; }
        public bool OnRetrieved { get; }
    }
}
