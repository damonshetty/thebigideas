using System.Diagnostics;

namespace AskSources.Mcp;

public static class ToolRunner
{
    public static string Call(string tool, Func<string> action)
    {
        var sw = Stopwatch.StartNew();
        string result;
        try
        {
            result = action();
        }
        catch
        {
            result = Replies.FailClosed();
        }
        EventLog.Current.Write("Information", "tool_call", new Dictionary<string, object?>
        {
            ["tool"] = tool,
            ["outcome"] = Replies.Outcome(result),
            ["ms"] = sw.ElapsedMilliseconds,
        });
        return result;
    }
}
