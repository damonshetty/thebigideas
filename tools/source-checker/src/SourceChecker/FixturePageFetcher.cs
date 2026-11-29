using System.Text.Json;

namespace SourceChecker;

public sealed class FixturePageFetcher : IPageFetcher
{
    readonly Dictionary<string, FixturePage> _pages;

    public FixturePageFetcher(string fixturesDirectory)
    {
        var manifestPath = Path.Combine(fixturesDirectory, "manifest.json");
        var manifest = JsonSerializer.Deserialize<FixtureManifest>(File.ReadAllText(manifestPath), JsonOptions.Read)
            ?? throw new InvalidOperationException("The fixture manifest is empty.");
        _pages = new Dictionary<string, FixturePage>(StringComparer.OrdinalIgnoreCase);
        foreach (var (url, page) in manifest.Pages)
        {
            page.Url = url;
            page.Directory = fixturesDirectory;
            _pages[Normal(url)] = page;
        }
    }

    public Task<PageSnapshot> FetchAsync(Uri url, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (!_pages.TryGetValue(Normal(url.AbsoluteUri), out var page))
        {
            return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.NetworkError, "No saved page for this address. Offline mode does not open the live web.", cacheable: false));
        }
        if (string.Equals(page.Robots, "disallow", StringComparison.OrdinalIgnoreCase))
            return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.RobotsDenied, "robots.txt asks this checker not to fetch the page."));
        if (string.Equals(page.Robots, "unreadable", StringComparison.OrdinalIgnoreCase))
            return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.RobotsUnreadable, "robots.txt could not be read, so the page was not fetched.", cacheable: false));

        var status = page.Status;
        if (status is 404 or 410)
            return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.NotFound, "The saved page is a not-found result.", status));
        if (status is 401 or 403 or 429 or 451)
            return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.Blocked, "The saved page is a refusal.", status));
        if (status is >= 500 and <= 599)
            return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.ServerError, "The saved page is a server error.", status));
        if (status == 0)
            return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.Timeout, "The saved page is a timeout.", cacheable: false));

        var media = page.ContentType ?? "text/html";
        if (media.Contains("pdf", StringComparison.OrdinalIgnoreCase))
            return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.NonText, "The saved file is a PDF.", status, media));

        var raw = page.Body ?? "";
        if (!string.IsNullOrWhiteSpace(page.File))
            raw = File.ReadAllText(Path.Combine(page.Directory, page.File));
        var extracted = HtmlTextExtractor.Extract(raw, url);
        var instructions = InjectionScanner.ContainsInstructions(extracted.Text);
        return Task.FromResult(Pages.Make(url.AbsoluteUri, FetchOutcome.Fetched, null, status == 0 ? 200 : status, media, extracted.Text, extracted.Links, page.Truncated, instructions));
    }

    static string Normal(string url) => url.Trim().TrimEnd('/');

    sealed class FixtureManifest
    {
        public Dictionary<string, FixturePage> Pages { get; set; } = new();
    }

    sealed class FixturePage
    {
        public int Status { get; set; } = 200;
        public string? ContentType { get; set; }
        public string? File { get; set; }
        public string? Body { get; set; }
        public string? Robots { get; set; }
        public bool Truncated { get; set; }
        public string Url { get; set; } = "";
        public string Directory { get; set; } = "";
    }
}
