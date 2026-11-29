namespace TheBigIdeas.AppHost;

public static class RepositoryLayout
{
    public static string RootFrom(string start)
    {
        if (string.IsNullOrWhiteSpace(start))
            throw new InvalidOperationException("Cannot find the repository root from an empty path.");

        var dir = new DirectoryInfo(Path.GetFullPath(start));
        while (dir is not null)
        {
            if (File.Exists(Path.Combine(dir.FullName, "app", "package.json"))
                && Directory.Exists(Path.Combine(dir.FullName, "mcp", "AskSources.Mcp"))
                && Directory.Exists(Path.Combine(dir.FullName, "aspire")))
                return dir.FullName;
            dir = dir.Parent;
        }

        throw new InvalidOperationException($"Repository root not found from {start}.");
    }
}
