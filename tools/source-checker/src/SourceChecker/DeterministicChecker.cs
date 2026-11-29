namespace SourceChecker;

public static class DeterministicChecker
{
    public const int ShortPage = 40;
    public const int ThinPage = 200;

    public static CheckOutcome Evaluate(StoredFact fact, PageSnapshot page)
    {
        var reasons = new List<string>();
        var details = new List<string>();
        if (page.ContainedInstructions) reasons.Add("instructions_in_page");
        if (page.Truncated) reasons.Add("truncated");

        if (MapFetch(page, reasons, details) is SupportStatus fetched)
            return Finish(fact, page, fetched, reasons, details, snippet: null);

        if (string.IsNullOrWhiteSpace(page.Text) || page.Text.Length < ShortPage)
        {
            var claims = ClaimMatcher.From(fact);
            if (AllClaimsPass(page.Text, claims, out var passReasons, out _, out _) && passReasons.Count > 0)
                return Finish(fact, page, SupportStatus.Supported, Merge(reasons, passReasons), details, SnippetAround(page, claims));
            reasons.Add("too_short");
            return Finish(fact, page, SupportStatus.NeedsALook, reasons, details, TextNormaliser.Snippet(page.Text, null));
        }

        var found = ClaimMatcher.From(fact);
        AllClaimsPass(page.Text, found, out var passes, out var failures, out var failureDetails);
        if (failures.Count == 0 && passes.Count == 0)
        {
            reasons.Add("nothing_distinctive");
            return Finish(fact, page, SupportStatus.NeedsALook, reasons, details, TextNormaliser.Snippet(page.Text, null));
        }

        reasons.AddRange(passes);
        reasons.AddRange(failures);
        details.AddRange(failureDetails);
        if (failures.Count > 0)
        {
            var status = page.Truncated || page.Text.Length < ThinPage
                ? SupportStatus.NeedsALook
                : SupportStatus.NotSupported;
            var needle = failureDetails.Count > 0 ? found.Quote : null;
            return Finish(fact, page, status, reasons, details, TextNormaliser.Snippet(page.Text, needle ?? page.Text));
        }

        return Finish(fact, page, SupportStatus.Supported, reasons, details, SnippetAround(page, found));
    }

    static SupportStatus? MapFetch(PageSnapshot page, List<string> reasons, List<string> details)
    {
        switch (page.Outcome)
        {
            case FetchOutcome.Fetched:
                return null;
            case FetchOutcome.NotFound:
                reasons.Add("page_not_found");
                if (page.StatusCode is int code) details.Add($"HTTP {code}.");
                return SupportStatus.SourceDead;
            case FetchOutcome.ServerError:
                reasons.Add("page_error");
                if (page.StatusCode is int server) details.Add($"HTTP {server}.");
                return SupportStatus.SourceDead;
            case FetchOutcome.Timeout:
                reasons.Add("timed_out");
                return SupportStatus.SourceDead;
            case FetchOutcome.NetworkError:
                reasons.Add("network_error");
                if (!string.IsNullOrWhiteSpace(page.Error)) details.Add(page.Error);
                return SupportStatus.SourceDead;
            case FetchOutcome.Blocked:
                reasons.Add("blocked");
                if (page.StatusCode is int blocked) details.Add($"HTTP {blocked}.");
                return SupportStatus.NeedsALook;
            case FetchOutcome.RobotsDenied:
                reasons.Add("robots_denied");
                return SupportStatus.NeedsALook;
            case FetchOutcome.RobotsUnreadable:
                reasons.Add("robots_unreadable");
                return SupportStatus.NeedsALook;
            case FetchOutcome.RefusedPrivateHost:
                reasons.Add("private_host_refused");
                return SupportStatus.NeedsALook;
            case FetchOutcome.NonText:
                reasons.Add("non_text");
                if (!string.IsNullOrWhiteSpace(page.ContentType)) details.Add(page.ContentType);
                return SupportStatus.NeedsALook;
            default:
                reasons.Add("network_error");
                return SupportStatus.NeedsALook;
        }
    }

    static bool AllClaimsPass(
        string page,
        Claims claims,
        out List<string> passes,
        out List<string> failures,
        out List<string> failureDetails)
    {
        passes = [];
        failures = [];
        failureDetails = [];
        if (claims.Quote is not null)
        {
            if (ClaimMatcher.HasQuote(page, claims.Quote)) passes.Add("quote_matched");
            else
            {
                failures.Add("quote_missing");
                failureDetails.Add("Looked for: " + TextNormaliser.Ellipsis(claims.Quote, 180));
            }
        }
        foreach (var number in claims.Numbers)
        {
            if (ClaimMatcher.HasNumber(page, number)) passes.Add("number_matched");
            else
            {
                failures.Add("number_missing");
                failureDetails.Add("Missing number: " + number.Literal);
            }
        }
        foreach (var name in claims.Names)
        {
            if (ClaimMatcher.HasName(page, name)) passes.Add("name_matched");
            else
            {
                failures.Add("name_missing");
                failureDetails.Add("Missing name: " + name);
            }
        }
        foreach (var year in claims.Years)
        {
            if (ClaimMatcher.HasYear(page, year)) passes.Add("date_matched");
            else
            {
                failures.Add("date_missing");
                failureDetails.Add("Missing date: " + year);
            }
        }
        passes = passes.Distinct(StringComparer.Ordinal).ToList();
        failures = failures.Distinct(StringComparer.Ordinal).ToList();
        return failures.Count == 0 && passes.Count > 0;
    }

    static CheckOutcome Finish(
        StoredFact fact,
        PageSnapshot page,
        SupportStatus status,
        List<string> reasons,
        List<string> details,
        string? snippet)
    {
        if (HostRules.IsLeadOnly(HostRules.HostOf(fact.SourceUrl)))
        {
            reasons.Add("unacceptable_host");
            if (status == SupportStatus.Supported) status = SupportStatus.NeedsALook;
        }
        if (page.ContainedInstructions && status == SupportStatus.Supported)
            status = SupportStatus.NeedsALook;
        if (string.IsNullOrWhiteSpace(snippet)) snippet = null;
        return new CheckOutcome(status, reasons.Distinct(StringComparer.Ordinal).ToList(), details, snippet);
    }

    static List<string> Merge(List<string> reasons, List<string> more)
    {
        reasons.AddRange(more);
        return reasons;
    }

    static string? SnippetAround(PageSnapshot page, Claims claims)
    {
        var needle = claims.Quote
            ?? claims.Numbers.FirstOrDefault()?.Literal
            ?? claims.Names.FirstOrDefault()
            ?? claims.Years.FirstOrDefault();
        return TextNormaliser.Snippet(page.Text, needle);
    }
}
