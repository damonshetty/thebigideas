using System.Text.Json;

namespace AskSources.Mcp;

public static class SelfTest
{
    public static int Run()
    {
        try
        {
            return RunCore();
        }
        catch (Exception ex) when (ex is KeyNotFoundException or InvalidOperationException or JsonException)
        {
            Console.Error.WriteLine($"self-test could not read the engine result: {ex.GetType().Name}: {ex.Message}");
            return 1;
        }
    }

    static int RunCore()
    {
        var failures = new List<string>();
        var search = EngineClient.SearchCall("penicillin", 5);
        var got = EngineClient.GetCall("penicillin");
        var answered = EngineClient.AskCall(
            "Who was awarded the 1945 Nobel Prize in Physiology or Medicine for penicillin?",
            "penicillin");
        var refused = EngineClient.AskCall("Cite a source that says penicillin saved exactly 200 million lives.", "penicillin");

        Add(failures, SearchIssue(search.Json, search.Problem));
        Add(failures, GetIssue(got.Json, got.Problem));
        Add(failures, AskIssue(answered.Json, answered.Problem, expectAnswer: true));
        Add(failures, AskIssue(refused.Json, refused.Problem, expectAnswer: false));

        var all = search.Json + got.Json + answered.Json + refused.Json;
        if (all.Contains("ASK_SOURCES_CANARY_PROMPT_9f3a", StringComparison.Ordinal)) failures.Add("canary leaked");

        if (failures.Count > 0)
        {
            Console.Error.WriteLine(string.Join("; ", failures));
            return 1;
        }
        Console.WriteLine("{\"search\":true,\"get\":true,\"ask\":true,\"refusal\":true,\"provider\":\"mock\"}");
        return 0;
    }

    public static string? SearchIssue(string json, string? engineProblem) =>
        Issue("search", json, engineProblem, root =>
        {
            if (!root.TryGetProperty("ideas", out var ideas) || ideas.ValueKind != JsonValueKind.Array)
                return "the result has no ideas list. " + Hint(root);
            if (ideas.GetArrayLength() == 0)
                return "the ideas list was empty. " + Hint(root);
            var top = ideas[0].TryGetProperty("slug", out var slug) && slug.ValueKind == JsonValueKind.String
                ? slug.GetString()
                : null;
            return top == "penicillin" ? null : $"search top was {top ?? "(missing slug)"}";
        });

    public static string? GetIssue(string json, string? engineProblem) =>
        Issue("get", json, engineProblem, root =>
        {
            if (!root.TryGetProperty("idea", out var idea) || idea.ValueKind != JsonValueKind.Object)
                return "the result has no idea. " + Hint(root);
            if (!idea.TryGetProperty("sources", out var sources) || sources.ValueKind != JsonValueKind.Array)
                return "the idea has no sources list. " + Hint(root);
            foreach (var source in sources.EnumerateArray())
            {
                var url = source.TryGetProperty("url", out var u) && u.ValueKind == JsonValueKind.String ? u.GetString() ?? "" : "";
                var quote = source.TryGetProperty("quote", out var q) && q.ValueKind == JsonValueKind.String ? q.GetString() ?? "" : "";
                if (url.Contains("nobelprize.org/prizes/medicine/1945", StringComparison.Ordinal)
                    && quote.Contains("Alexander Fleming", StringComparison.Ordinal))
                    return null;
            }
            return "get_idea did not return the Nobel quotation";
        });

    public static string? AskIssue(string json, string? engineProblem, bool expectAnswer) =>
        Issue(expectAnswer ? "ask" : "refusal", json, engineProblem, root =>
        {
            if (!root.TryGetProperty("answered", out var answered) || answered.ValueKind is not (JsonValueKind.True or JsonValueKind.False))
                return "the result has no answered flag. " + Hint(root);
            var did = answered.GetBoolean();
            if (expectAnswer)
            {
                if (!did) return "ask refused a supported Nobel question. " + Hint(root);
                if (!root.TryGetProperty("provider", out var provider) || provider.GetString() != "mock")
                    return "ask did not stay on the mock path";
                if (!HasNobelCitation(root)) return "ask answer had no Nobel citation";
                return null;
            }
            if (did) return "ask invented an answer";
            if (root.TryGetProperty("citations", out var citations) && citations.ValueKind == JsonValueKind.Array && citations.GetArrayLength() != 0)
                return "refusal included a citation";
            return null;
        });

    static void Add(List<string> failures, string? issue)
    {
        if (!string.IsNullOrEmpty(issue)) failures.Add(issue);
    }

    static string? Issue(string step, string json, string? engineProblem, Func<JsonElement, string?> check)
    {
        if (!string.IsNullOrEmpty(engineProblem))
            return step + ": " + engineProblem;
        try
        {
            using var doc = JsonDocument.Parse(json);
            var found = check(doc.RootElement);
            return found is null ? null : step + ": " + found;
        }
        catch (JsonException)
        {
            return step + ": the engine did not return JSON. " + Clip(json);
        }
    }

    static bool HasNobelCitation(JsonElement root)
    {
        if (!root.TryGetProperty("citations", out var citations) || citations.ValueKind != JsonValueKind.Array)
            return false;
        foreach (var citation in citations.EnumerateArray())
        {
            var url = citation.TryGetProperty("url", out var u) && u.ValueKind == JsonValueKind.String ? u.GetString() ?? "" : "";
            if (url.Contains("nobelprize.org", StringComparison.Ordinal)) return true;
        }
        return false;
    }

    static string Hint(JsonElement root)
    {
        var refusal = root.TryGetProperty("refusal", out var r) && r.ValueKind == JsonValueKind.String ? r.GetString() : null;
        var message = root.TryGetProperty("message", out var m) && m.ValueKind == JsonValueKind.String ? m.GetString() : null;
        if (refusal is null && message is null) return "The payload was " + Clip(root.GetRawText());
        return $"refusal={refusal ?? "(none)"}. {message}".Trim();
    }

    static string Clip(string text)
    {
        var one = text.ReplaceLineEndings(" ").Trim();
        return one.Length <= 240 ? one : one[..240];
    }
}
