using System.Text.RegularExpressions;

namespace SourceChecker;

public static partial class FixProposer
{
    public static ProposedFix Propose(StoredFact fact, PageSnapshot page, SupportStatus status, IReadOnlyList<string> reasons, string? modelSuggestion)
    {
        if (status == SupportStatus.Supported && !reasons.Contains("unacceptable_host", StringComparer.Ordinal))
        {
            return new ProposedFix
            {
                Summary = "None. The cited page still shows this fact. The checked-on date was not changed.",
                ReplacementClass = "none",
                Checked = true,
                Applied = false,
            };
        }

        var leads = new List<LeadLink>();
        string? replacement = null;
        void Consider(string? url)
        {
            if (!Uri.TryCreate((url ?? "").Trim(), UriKind.Absolute, out var uri)) return;
            if (!HostRules.IsHttp(uri) || HostRules.IsPrivateHost(uri.Host)) return;
            if (Same(uri.AbsoluteUri, fact.SourceUrl)) return;
            if (HostRules.IsLeadOnly(uri.Host))
            {
                AddLead(leads, uri.AbsoluteUri, HostRules.LeadReason(uri.Host));
                return;
            }
            if (replacement is null && HostRules.IsPreferred(uri.Host))
            {
                replacement = uri.AbsoluteUri;
                return;
            }
            AddLead(leads, uri.AbsoluteUri, "Not classified as an official or primary source. Open it before using it.");
        }

        foreach (var link in page.Links) Consider(link);
        foreach (var url in Urls().Matches(fact.SourceNote ?? "").Select(match => match.Value)) Consider(url);
        Consider(modelSuggestion);

        if (HostRules.IsLeadOnly(HostRules.HostOf(fact.SourceUrl)))
            AddLead(leads, fact.SourceUrl, HostRules.LeadReason(HostRules.HostOf(fact.SourceUrl)));

        var summary = SummaryFor(fact, status, reasons, replacement, leads);
        return new ProposedFix
        {
            Summary = summary,
            ReplacementUrl = replacement,
            ReplacementClass = replacement is null ? "none" : "official_or_primary_candidate",
            Checked = false,
            Applied = false,
            Leads = leads.Take(6).ToList(),
        };
    }

    static string SummaryFor(StoredFact fact, SupportStatus status, IReadOnlyList<string> reasons, string? replacement, List<LeadLink> leads)
    {
        var caution = reasons.Contains("instructions_in_page", StringComparer.Ordinal)
            ? "The page contained text that looks like an instruction to an assistant. It was not followed. "
            : "";
        var host = HostRules.HostOf(fact.SourceUrl);
        if (HostRules.IsLeadOnly(host))
        {
            var lead = HostRules.LeadReason(host);
            if (replacement is not null)
                return caution + lead + " A link found with the fact points at a page that looks official or primary. It was not opened in this run. Approve it only after you have read it. Nothing was changed.";
            return caution + lead + " No acceptable replacement was found automatically. Nothing was changed.";
        }
        if (status == SupportStatus.SourceDead && replacement is not null)
            return caution + "The cited page could not be opened. A different official-looking address was found in the note or on a saved copy. It was not opened in this run. Nothing was changed.";
        if (status == SupportStatus.SourceDead)
            return caution + (leads.Count > 0
                ? "The cited page could not be opened. The addresses below are leads only, not replacement sources. Nothing was changed."
                : "The cited page could not be opened. No acceptable replacement was found automatically. Nothing was changed.");
        if (status == SupportStatus.NeedsALook
            && reasons.Contains("instructions_in_page", StringComparer.Ordinal)
            && reasons.Contains("quote_matched", StringComparer.Ordinal)
            && replacement is null)
            return caution + "The stored wording is on the page, but the page also tries to instruct the checker, so this is not marked supported. Nothing was changed.";
        if (replacement is not null)
            return caution + "The cited page does not clearly support the fact. A different official-looking address was found. It was not opened in this run. Nothing was changed.";
        if (leads.Count > 0)
            return caution + "The cited page does not clearly support the fact. The addresses below are leads only. Wikipedia and aggregators are not acceptable replacement sources. Nothing was changed.";
        return caution + "The cited page does not clearly support the fact. No acceptable replacement was found automatically. Nothing was changed.";
    }

    static void AddLead(List<LeadLink> leads, string url, string why)
    {
        if (leads.Any(lead => Same(lead.Url, url))) return;
        leads.Add(new LeadLink(url, why));
    }

    static bool Same(string left, string right)
    {
        static string Key(string value)
        {
            var trimmed = value.Trim().TrimEnd('/');
            return trimmed;
        }
        return string.Equals(Key(left), Key(right), StringComparison.OrdinalIgnoreCase);
    }

    [GeneratedRegex(@"https?://[^\s<>""']+", RegexOptions.IgnoreCase)]
    private static partial Regex Urls();
}
