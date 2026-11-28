using System.Text.RegularExpressions;

namespace AskSources.Mcp;

/// <summary>
/// Bounds and slug shape only. Does not strip phrases: the Node engine still sees the question.
/// </summary>
public static partial class ToolInput
{
    public const int MaxArgChars = 16_000;

    [GeneratedRegex("^[a-z0-9-]{1,80}$", RegexOptions.CultureInvariant)]
    private static partial Regex SlugPattern();

    public static bool WithinLimit(string? value) => value is null || value.Length <= MaxArgChars;

    /// <summary>
    /// Empty is allowed only when the slug is optional (ask and search).
    /// A slug that is present must match the engine's shape, after trim and lower-case.
    /// </summary>
    public static bool TryNormaliseSlug(string? slug, bool required, out string normalised)
    {
        normalised = (slug ?? "").Trim().ToLowerInvariant();
        if (normalised.Length == 0)
            return !required;
        if (normalised.Length > 80)
            return false;
        return SlugPattern().IsMatch(normalised);
    }
}
