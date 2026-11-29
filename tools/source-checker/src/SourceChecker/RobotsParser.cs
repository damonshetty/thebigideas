namespace SourceChecker;

public sealed class RobotsRules
{
    readonly List<Group> _groups;
    public RobotsRules(List<Group> groups) => _groups = groups;

    public sealed record Group(List<string> Agents, List<Rule> Rules, int? CrawlDelaySeconds);
    public readonly record struct Rule(bool Allow, string Path);

    public static RobotsRules AllowAll { get; } = new([]);

    public bool Allowed(string userAgent, string path)
    {
        var group = Choose(userAgent);
        if (group is null) return true;
        path = string.IsNullOrEmpty(path) ? "/" : path;
        Rule? best = null;
        var bestLength = -1;
        foreach (var rule in group.Rules)
        {
            if (rule.Path.Length == 0) continue;
            if (!PathMatches(rule.Path, path)) continue;
            var length = rule.Path.TrimEnd('$').Length;
            if (length > bestLength || (length == bestLength && rule.Allow && best is { Allow: false }))
            {
                best = rule;
                bestLength = length;
            }
        }
        return best?.Allow ?? true;
    }

    public int CrawlDelaySeconds(string userAgent)
    {
        var delay = Choose(userAgent)?.CrawlDelaySeconds ?? 0;
        if (delay < 0) return 0;
        return Math.Min(delay, 30);
    }

    Group? Choose(string userAgent)
    {
        Group? star = null;
        Group? specific = null;
        var specificLength = -1;
        foreach (var group in _groups)
        {
            foreach (var agent in group.Agents)
            {
                if (agent == "*")
                {
                    star ??= group;
                    continue;
                }
                if (userAgent.Contains(agent, StringComparison.OrdinalIgnoreCase) && agent.Length > specificLength)
                {
                    specific = group;
                    specificLength = agent.Length;
                }
            }
        }
        return specific ?? star;
    }

    public static bool PathMatches(string pattern, string path)
    {
        var anchored = pattern.EndsWith('$');
        if (anchored) pattern = pattern[..^1];
        var pi = 0;
        var si = 0;
        var starPi = -1;
        var starSi = -1;
        while (si < path.Length)
        {
            if (pi < pattern.Length && pattern[pi] == '*')
            {
                starPi = pi++;
                starSi = si;
                continue;
            }
            if (pi < pattern.Length && pattern[pi] == path[si])
            {
                pi++;
                si++;
                continue;
            }
            // A rule without '$' is a prefix. Once the pattern is used up, the rest of the path is allowed.
            if (pi == pattern.Length) return !anchored;
            if (starPi >= 0)
            {
                pi = starPi + 1;
                si = ++starSi;
                continue;
            }
            return false;
        }
        while (pi < pattern.Length && pattern[pi] == '*') pi++;
        return pi == pattern.Length;
    }
}

public static class RobotsParser
{
    public static RobotsRules Parse(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return RobotsRules.AllowAll;
        var groups = new List<RobotsRules.Group>();
        List<string>? agents = null;
        List<RobotsRules.Rule>? rules = null;
        int? delay = null;
        var seenRule = false;

        void Flush()
        {
            if (agents is null || agents.Count == 0) return;
            groups.Add(new RobotsRules.Group(agents, rules ?? [], delay));
            agents = null;
            rules = null;
            delay = null;
            seenRule = false;
        }

        foreach (var raw in text.Replace("\r\n", "\n", StringComparison.Ordinal).Split('\n'))
        {
            var line = raw;
            var hash = line.IndexOf('#');
            if (hash >= 0) line = line[..hash];
            line = line.Trim();
            if (line.Length == 0) continue;
            var colon = line.IndexOf(':');
            if (colon <= 0) continue;
            var key = line[..colon].Trim();
            var value = line[(colon + 1)..].Trim();
            if (key.Equals("user-agent", StringComparison.OrdinalIgnoreCase))
            {
                if (seenRule) Flush();
                agents ??= [];
                if (value.Length > 0) agents.Add(value);
                continue;
            }
            if (agents is null) continue;
            seenRule = true;
            if (key.Equals("allow", StringComparison.OrdinalIgnoreCase))
            {
                rules ??= [];
                rules.Add(new RobotsRules.Rule(true, value));
            }
            else if (key.Equals("disallow", StringComparison.OrdinalIgnoreCase))
            {
                rules ??= [];
                rules.Add(new RobotsRules.Rule(false, value));
            }
            else if (key.Equals("crawl-delay", StringComparison.OrdinalIgnoreCase)
                && double.TryParse(value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var seconds))
            {
                delay = (int)Math.Ceiling(seconds);
            }
        }
        Flush();
        return new RobotsRules(groups);
    }
}
