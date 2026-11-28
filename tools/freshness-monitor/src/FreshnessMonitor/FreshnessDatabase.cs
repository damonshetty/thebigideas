using SourceChecker;

namespace FreshnessMonitor;

public static class FreshnessDatabase
{
    public static string ConnectionString(FreshnessSettings settings, IReadOnlyDictionary<string, string?> env, string? repoRoot)
    {
        var url = settings.DatabaseUrl;
        if (string.IsNullOrWhiteSpace(url) && repoRoot is not null)
            url = DatabaseUrl.Resolve(env, repoRoot);
        if (string.IsNullOrWhiteSpace(url))
            throw new InvalidOperationException("No database address is set. Set SOURCE_CHECKER_DATABASE_URL.");
        return ConnectionGuard.RequireReadOnly(url, settings.AllowRemote);
    }
}
