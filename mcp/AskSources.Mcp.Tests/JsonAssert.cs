using System.Text.Json;

namespace AskSources.Mcp.Tests;

static class JsonAssert
{
    public const string Canary = "ASK_SOURCES_CANARY_PROMPT_9f3a";

    public static JsonElement Parse(string json)
    {
        using var doc = JsonDocument.Parse(json);
        return doc.RootElement.Clone();
    }

    public static void Refused(string json, string code, params string[] absent)
    {
        var root = Parse(json);
        Assert.False(root.GetProperty("answered").GetBoolean());
        Assert.Equal(code, root.GetProperty("refusal").GetString());
        Assert.Equal(0, root.GetProperty("citations").GetArrayLength());
        Assert.DoesNotContain(Canary, json);
        foreach (var piece in absent)
            Assert.DoesNotContain(piece, json);
    }
}
