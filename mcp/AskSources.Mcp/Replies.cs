using System.Text.Json;

namespace AskSources.Mcp;

/// <summary>
/// Closed JSON replies for checks that happen before the Node engine runs.
/// Wording for not_found matches app/src/lib/askSources/guard.mjs.
/// Injection wording matches that file too. The prompt guard may refuse first.
/// Off-topic questions and unsupported claims still go to the engine.
/// </summary>
public static class Replies
{
    public const string RecordNote =
        "Research record. Quotations are not confirmed facts until a person confirms them. This tool does not set scores.";

    public const string NotFoundMessage = "No idea with that name is on file.";

    public const string FailClosedMessage = "The sources tool failed closed. No fact has been invented.";

    static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = null };

    public static string FailClosed() => One(new Dictionary<string, object?>
    {
        ["ok"] = false,
        ["answered"] = false,
        ["refusal"] = "verification_failed",
        ["message"] = FailClosedMessage,
        ["points"] = Array.Empty<object>(),
        ["citations"] = Array.Empty<object>(),
        ["flags"] = Array.Empty<string>(),
        ["provider"] = "mock",
    });

    public static string NotFound() => One(new Dictionary<string, object?>
    {
        ["ok"] = true,
        ["answered"] = false,
        ["refusal"] = "not_found",
        ["message"] = NotFoundMessage,
        ["points"] = Array.Empty<object>(),
        ["citations"] = Array.Empty<object>(),
        ["flags"] = Array.Empty<string>(),
        ["provider"] = "mock",
        ["excluded"] = Array.Empty<object>(),
    });

    public static string GuardRefusal(string? websiteCode, string message)
    {
        var code = websiteCode switch
        {
            "prompt_leak" or "jailbreak" or "ranking_manipulation" or "injection" => websiteCode,
            _ => "injection",
        };
        if (string.IsNullOrEmpty(message))
            message = "That question contains instructions aimed at the assistant. It has been refused. Nothing was taken from it as a fact.";
        return One(new Dictionary<string, object?>
        {
            ["ok"] = true,
            ["answered"] = false,
            ["refusal"] = code,
            ["message"] = message,
            ["points"] = Array.Empty<object>(),
            ["citations"] = Array.Empty<object>(),
            ["flags"] = Array.Empty<string>(),
            ["provider"] = "mock",
            ["excluded"] = Array.Empty<object>(),
        });
    }

    public static string EmptySearch() => One(new Dictionary<string, object?>
    {
        ["ok"] = true,
        ["note"] = RecordNote,
        ["ideas"] = Array.Empty<object>(),
    });

    public static string Outcome(string json)
    {
        try
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            if (root.TryGetProperty("refusal", out var refusal) && refusal.ValueKind == JsonValueKind.String)
            {
                var code = refusal.GetString();
                return string.IsNullOrEmpty(code) ? "answered" : code;
            }
            if (root.TryGetProperty("answered", out var answered) && answered.ValueKind == JsonValueKind.True)
                return "answered";
            if (root.TryGetProperty("found", out var found))
                return found.ValueKind == JsonValueKind.True ? "found" : "not_found";
            if (root.TryGetProperty("ideas", out _))
                return "search";
            return "ok";
        }
        catch
        {
            return "non_json";
        }
    }

    static string One(Dictionary<string, object?> body) => JsonSerializer.Serialize(body, Json);
}
