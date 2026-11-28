namespace AskSources.Mcp;

public enum BearerDecision
{
    NotConfigured,
    Missing,
    Rejected,
    Accepted,
}

public static class BearerCheck
{
    /// <summary>
    /// A token is configured only when it is a single visible line: no spaces, quotes, or control characters.
    /// Empty, whitespace, or a broken value is treated as unset and HTTP refuses it.
    /// </summary>
    public static bool IsConfigured(string? token)
    {
        if (string.IsNullOrWhiteSpace(token))
            return false;
        if (token.Length > TokenComparer.MaxTokenChars)
            return false;
        foreach (var c in token)
        {
            if (char.IsWhiteSpace(c) || c < 0x21 || c is '"' or '\\')
                return false;
        }
        return true;
    }

    public static BearerDecision Decide(string? configured, string? authorizationHeader)
    {
        if (!IsConfigured(configured))
            return BearerDecision.NotConfigured;

        if (string.IsNullOrWhiteSpace(authorizationHeader))
            return BearerDecision.Missing;

        const string prefix = "Bearer ";
        if (!authorizationHeader.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
            return BearerDecision.Rejected;

        var presented = authorizationHeader[prefix.Length..].Trim();
        if (presented.Length == 0 || presented.Length > TokenComparer.MaxTokenChars)
            return BearerDecision.Rejected;
        if (presented.Any(char.IsWhiteSpace))
            return BearerDecision.Rejected;

        return TokenComparer.Equals(configured, presented)
            ? BearerDecision.Accepted
            : BearerDecision.Rejected;
    }
}
