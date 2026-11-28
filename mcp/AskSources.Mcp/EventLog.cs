using System.Globalization;
using System.Text.Json;

namespace AskSources.Mcp;

public interface IEventLog
{
    void Write(string level, string eventName, IReadOnlyDictionary<string, object?> fields);
}

public static class EventLog
{
    public static IEventLog Current { get; set; } = new StderrEventLog(secret: null);
}

public sealed class StderrEventLog : IEventLog
{
    readonly string? _secret;

    public StderrEventLog(string? secret) => _secret = secret;

    public void Write(string level, string eventName, IReadOnlyDictionary<string, object?> fields) =>
        Console.Error.WriteLine(EventLogFormat.Line(level, eventName, fields, _secret));
}

public sealed class ListEventLog : IEventLog
{
    readonly string? _secret;
    readonly object _gate = new();

    public ListEventLog(string? secret = null) => _secret = secret;

    public List<string> Lines { get; } = new();

    public void Write(string level, string eventName, IReadOnlyDictionary<string, object?> fields)
    {
        var line = EventLogFormat.Line(level, eventName, fields, _secret);
        lock (_gate)
            Lines.Add(line);
    }
}

public static class EventLogFormat
{
    static readonly string[] SensitiveKeys =
    [
        "token", "authorization", "password", "secret", "api_key", "apikey", "bearer", "cookie", "set-cookie",
    ];

    public static bool IsSensitiveKey(string key)
    {
        var folded = key.Replace("_", "", StringComparison.Ordinal).Replace("-", "", StringComparison.Ordinal);
        foreach (var name in SensitiveKeys)
        {
            if (key.Contains(name, StringComparison.OrdinalIgnoreCase) || folded.Contains(name, StringComparison.OrdinalIgnoreCase))
                return true;
        }
        return false;
    }

    public static string Scrub(string text, string? secret)
    {
        if (string.IsNullOrEmpty(secret) || secret.Length < 8 || string.IsNullOrEmpty(text))
            return text;
        return text.Replace(secret, "[redacted]", StringComparison.Ordinal);
    }

    public static string Line(string level, string eventName, IReadOnlyDictionary<string, object?> fields, string? secret)
    {
        var payload = new Dictionary<string, object?>(StringComparer.Ordinal)
        {
            ["time"] = DateTimeOffset.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture),
            ["level"] = level,
            ["event"] = eventName,
        };
        foreach (var pair in fields)
        {
            if (IsSensitiveKey(pair.Key))
                continue;
            var value = pair.Value switch
            {
                null => "",
                string s => s,
                _ => Convert.ToString(pair.Value, CultureInfo.InvariantCulture) ?? "",
            };
            payload[pair.Key] = Scrub(value, secret);
        }
        return Scrub(JsonSerializer.Serialize(payload), secret);
    }
}
