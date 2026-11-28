using System.Text;
using SourceChecker;

namespace FreshnessMonitor;

public static class SummaryLog
{
    public static IReadOnlyList<string> SkippedUrls(SourceCheckReport report)
    {
        var seen = new HashSet<string>(StringComparer.Ordinal);
        var urls = new List<string>();
        foreach (var finding in report.Findings)
        {
            if (!finding.Reasons.Contains("robots_denied")) continue;
            if (seen.Add(finding.SourceUrl)) urls.Add(finding.SourceUrl);
        }
        return urls;
    }

    public static string Render(SourceCheckReport report, IReadOnlyList<string> skippedUrls, string stem)
    {
        var sb = new StringBuilder();
        sb.Append(report.Summary).Append('\n');
        sb.Append("Database writes: ").Append(report.DatabaseWrites)
            .Append(". Database changed: ").Append(report.DatabaseChanged ? "yes" : "no").Append(".\n");
        if (skippedUrls.Count == 0)
            sb.Append("No page was skipped by robots.txt.\n");
        else
        {
            foreach (var url in skippedUrls)
                sb.Append(url).Append(" skipped by robots.txt\n");
        }
        sb.Append("Proposed replacements were not applied.\n");
        sb.Append("Reports: ").Append(stem).Append(".md and ").Append(stem).Append(".json\n");
        return sb.ToString();
    }
}
