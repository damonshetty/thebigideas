using System.Diagnostics;

namespace AskSources.Mcp;

public static class ToolRunner
{
    /// <summary>
    /// input is hashed for the span. It is not stored on the span and not written to the log.
    /// </summary>
    public static string Call(string tool, Func<string> action, string? input = null)
    {
        var privacy = Telemetry.Privacy(input);
        // Start a fresh timeline. The HTTP request activity is not one of our steps,
        // and copying it would leave a missing parent on the dashboard.
        var prior = Activity.Current;
        Activity.Current = null;
        try
        {
            string result;
            using (var activity = Telemetry.ActivitySource.StartActivity($"mcp.tool.{tool}", ActivityKind.Internal))
            {
                activity?.SetTag("mcp.tool.name", tool);
                activity?.SetTag("input.length", privacy.Length);
                activity?.SetTag("input.sha256", privacy.Sha256);
                activity?.SetTag("cost.label", "MOCK");
                var sw = Stopwatch.StartNew();
                try
                {
                    result = action();
                }
                catch
                {
                    result = Replies.FailClosed();
                }
                var outcome = Replies.Outcome(result);
                activity?.SetTag("mcp.outcome", outcome);
                activity?.SetTag("mcp.latency_ms", sw.ElapsedMilliseconds);
                Telemetry.RecordTool(tool, outcome, sw.Elapsed.TotalMilliseconds);
                EventLog.Current.Write("Information", "tool_call", new Dictionary<string, object?>
                {
                    ["tool"] = tool,
                    ["outcome"] = outcome,
                    ["ms"] = sw.ElapsedMilliseconds,
                });
            }
            return result;
        }
        finally
        {
            Activity.Current = prior;
        }
    }
}
