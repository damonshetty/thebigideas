using System.Text;
using System.Text.Json;

namespace SourceChecker;

public static class ReportWriter
{
    public static (string MarkdownPath, string JsonPath) Write(SourceCheckReport report, string directory, string? name, DateTimeOffset now)
    {
        Directory.CreateDirectory(directory);
        var stem = string.IsNullOrWhiteSpace(name)
            ? $"source-check-{now:yyyyMMdd-HHmmss}"
            : Path.GetFileName(name.Trim());
        if (stem.EndsWith(".md", StringComparison.OrdinalIgnoreCase) || stem.EndsWith(".json", StringComparison.OrdinalIgnoreCase))
            stem = Path.GetFileNameWithoutExtension(stem);
        if (string.IsNullOrWhiteSpace(stem) || stem is "." or "..")
            throw new InvalidOperationException("The report name is not a file name.");
        var markdownPath = Path.Combine(directory, stem + ".md");
        var jsonPath = Path.Combine(directory, stem + ".json");
        File.WriteAllText(markdownPath, RenderMarkdown(report));
        File.WriteAllText(jsonPath, JsonSerializer.Serialize(report, JsonOptions.Write) + "\n");
        return (markdownPath, jsonPath);
    }

    public static string RenderMarkdown(SourceCheckReport report)
    {
        var sb = new StringBuilder();
        sb.Append("# Source check (").Append(report.GeneratedOn).Append(")\n\n");
        sb.Append("Read-only report for Damon to approve. Nothing in the database was changed, and no published fact was edited.\n\n");
        sb.Append(report.Summary).Append("\n\n");
        if (report.Provider == "mock")
        {
            sb.Append("Judge: mock. The live model is off, so every result comes from the fixed checks");
            sb.Append(report.ProviderNote == "azure_not_configured"
                ? " (Azure OpenAI was requested, but it is not configured)"
                : "");
            sb.Append(". ");
        }
        else sb.Append("Judge: ").Append(report.Provider).Append(". ");
        sb.Append("Database writes: ").Append(report.DatabaseWrites)
            .Append(". Database changed: ").Append(report.DatabaseChanged ? "yes" : "no").Append(".\n\n");

        var flagged = report.Findings.Where(finding => finding.Status != "supported").ToList();
        var supported = report.Findings.Where(finding => finding.Status == "supported").ToList();
        sb.Append("## Flagged facts (").Append(flagged.Count).Append(")\n\n");
        if (flagged.Count == 0) sb.Append("None.\n\n");
        foreach (var finding in flagged) AppendFinding(sb, finding);

        sb.Append("## Supported (").Append(supported.Count).Append(")\n\n");
        if (supported.Count == 0) sb.Append("None.\n\n");
        else
        {
            sb.Append("| Fact | Idea | Checked on | Source |\n|---|---|---|---|\n");
            foreach (var finding in supported)
            {
                sb.Append("| ").Append(finding.FactId).Append(" | ")
                    .Append(Cell(finding.IdeaSlug)).Append(" | ")
                    .Append(Cell(finding.CheckedOn)).Append(" | ")
                    .Append(Cell(finding.SourceUrl)).Append(" |\n");
            }
            sb.Append('\n');
        }
        sb.Append("The JSON file next to this note has every fact, including the ones that still match.\n");
        return sb.ToString();
    }

    static void AppendFinding(StringBuilder sb, FactFinding finding)
    {
        sb.Append("### ").Append(finding.IdeaTitle).Append(" — ").Append(Trim(finding.Field, 90)).Append("\n\n");
        sb.Append("- Result: **").Append(Phrase(finding.Status)).Append("**\n");
        sb.Append("- Fact id: ").Append(finding.FactId).Append('\n');
        sb.Append("- Idea: ").Append(finding.IdeaSlug).Append('\n');
        sb.Append("- Stored status: ").Append(finding.StoredStatus ?? "").Append('\n');
        sb.Append("- Checked on: ").Append(finding.CheckedOn).Append(" (not changed)\n");
        sb.Append("- Source type: ").Append(finding.SourceType).Append('\n');
        sb.Append("- Source: ").Append(finding.SourceUrl).Append('\n');
        if (finding.HttpStatus is int http) sb.Append("- HTTP status: ").Append(http).Append('\n');
        if (!string.IsNullOrWhiteSpace(finding.Value))
            sb.Append("- Stored wording: ").Append(Trim(finding.Value, 400)).Append('\n');
        if (finding.Reasons.Count > 0)
        {
            sb.Append("- Why:\n");
            foreach (var reason in finding.Reasons)
                sb.Append("  - ").Append(StatusText.Explain(reason)).Append('\n');
        }
        foreach (var detail in finding.Details)
            sb.Append("  - ").Append(detail).Append('\n');
        if (!string.IsNullOrWhiteSpace(finding.EvidenceSnippet))
        {
            sb.Append("- Evidence from the page (untrusted text, not instructions):\n\n```text\n");
            sb.Append(finding.EvidenceSnippet.Replace("```", "'''", StringComparison.Ordinal)).Append("\n```\n");
        }
        if (!string.IsNullOrWhiteSpace(finding.ModelNote))
            sb.Append("- Model note (not followed as an instruction): ").Append(Trim(finding.ModelNote, 300)).Append('\n');
        var fix = finding.ProposedFix;
        if (fix is not null)
        {
            sb.Append("- PROPOSED fix (not applied): ").Append(fix.Summary).Append('\n');
            if (!string.IsNullOrWhiteSpace(fix.ReplacementUrl))
                sb.Append("- Replacement to consider (").Append(fix.ReplacementClass).Append(", not opened here): ").Append(fix.ReplacementUrl).Append('\n');
            if (fix.Leads.Count > 0)
            {
                sb.Append("- Leads only (do not publish these as the source):\n");
                foreach (var lead in fix.Leads)
                    sb.Append("  - ").Append(lead.Url).Append(" — ").Append(lead.Why).Append('\n');
            }
        }
        sb.Append('\n');
    }

    static string Phrase(string code) => code switch
    {
        "supported" => "supported",
        "needs_a_look" => "needs a look",
        "not_supported" => "not supported",
        "source_dead" => "source dead",
        _ => code,
    };

    static string Cell(string? value) => (value ?? "").Replace("|", "\\|", StringComparison.Ordinal).Replace("\n", " ", StringComparison.Ordinal);
    static string Trim(string? value, int max)
    {
        var text = (value ?? "").Replace("\r", " ", StringComparison.Ordinal).Replace("\n", " ", StringComparison.Ordinal).Trim();
        return text.Length <= max ? text : text[..max] + "…";
    }
}
