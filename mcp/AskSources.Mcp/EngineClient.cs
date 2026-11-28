using System.Diagnostics;
using System.Text;

namespace AskSources.Mcp;

/// <summary>
/// Runs the shared Node engine. The C# server does not reimplement grounding.
/// The child is forced onto the offline path so this process cannot spend on a live model.
/// </summary>
public static class EngineClient
{
    public static string RepoRoot()
    {
        var fromEnv = Environment.GetEnvironmentVariable("ASK_SOURCES_ROOT");
        if (!string.IsNullOrWhiteSpace(fromEnv) && LooksLikeRepo(fromEnv)) return Path.GetFullPath(fromEnv);

        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            if (LooksLikeRepo(dir.FullName)) return dir.FullName;
            dir = dir.Parent;
        }
        throw new InvalidOperationException("Could not find the repository root. Set ASK_SOURCES_ROOT.");
    }

    static bool LooksLikeRepo(string root) =>
        File.Exists(Path.Combine(root, "app", "src", "lib", "askSources", "cli.mjs"))
        && Directory.Exists(Path.Combine(root, "research", "ideas"));

    public static string Search(string? query, int limit) => SearchCall(query, limit).Json;

    public static string Get(string? slug) => GetCall(slug).Json;

    public static string Ask(string? question, string? slug) => AskCall(question, slug).Json;

    public static EngineCall SearchCall(string? query, int limit)
    {
        var n = Math.Clamp(limit, 1, 20);
        return Call("search", ("query", query ?? ""), ("limit", n.ToString()));
    }

    public static EngineCall GetCall(string? slug) => Call("get", ("slug", slug ?? ""));

    public static EngineCall AskCall(string? question, string? slug) =>
        Call("ask", ("question", question ?? ""), ("slug", slug ?? ""));

    public static string Run(string command, params (string Name, string Value)[] args) =>
        Call(command, args).Json;

    public static EngineCall Call(string command, params (string Name, string Value)[] args)
    {
        try
        {
            var root = RepoRoot();
            var cli = Path.Combine(root, "app", "src", "lib", "askSources", "cli.mjs");
            var psi = new ProcessStartInfo
            {
                FileName = "node",
                WorkingDirectory = root,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8,
            };
            psi.ArgumentList.Add(cli);
            psi.ArgumentList.Add(command);
            foreach (var (name, value) in args)
            {
                psi.ArgumentList.Add("--" + name);
                psi.ArgumentList.Add(value);
            }
            // Offline only. Do not forward a live-model switch into the child.
            // Tracing must not write a file or call the network from this process.
            // The dashboard calls the engine itself and is not affected.
            psi.Environment["ASK_SOURCES_PROVIDER"] = "mock";
            psi.Environment["PORTFOLIO_MODE"] = "true";
            psi.Environment["ASK_SOURCES_ALLOW_LIVE"] = "false";
            psi.Environment["ASK_SOURCES_TRACE_LOCAL"] = "false";
            psi.Environment["ASK_SOURCES_OTEL_EXPORTER"] = "local";
            psi.Environment.Remove("AZURE_OPENAI_API_KEY");
            psi.Environment.Remove("ASK_SOURCES_TRACE_DIR");
            psi.Environment.Remove("ASK_SOURCES_AZURE_OTLP_TRACES_URL");
            psi.Environment.Remove("APPLICATIONINSIGHTS_CONNECTION_STRING");

            using var process = Process.Start(psi) ?? throw new InvalidOperationException("node did not start");
            var stdout = process.StandardOutput.ReadToEnd();
            var stderr = process.StandardError.ReadToEnd();
            if (!process.WaitForExit(20_000))
            {
                try { process.Kill(entireProcessTree: true); } catch { /* already gone */ }
                return new EngineCall(Refusal(), "The sources engine did not finish within 20 seconds.");
            }
            if (process.ExitCode != 0 || string.IsNullOrWhiteSpace(stdout))
                return new EngineCall(Refusal(), EngineProblem(process.ExitCode, stderr));
            return new EngineCall(stdout.Trim(), null);
        }
        catch (Exception ex)
        {
            return new EngineCall(Refusal(), "The sources engine did not start: " + ex.GetType().Name);
        }
    }

    static string EngineProblem(int exitCode, string stderr)
    {
        var detail = Compact(stderr);
        if (detail.Length == 0)
            return $"The sources engine stopped (exit {exitCode}) and printed no error.";
        return $"The sources engine stopped (exit {exitCode}): {detail}";
    }

    static string Compact(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return "";
        var one = System.Text.RegularExpressions.Regex.Replace(text, @"\s+", " ").Trim();
        one = System.Text.RegularExpressions.Regex.Replace(one, @"Bearer\s+\S+", "Bearer [redacted]", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        one = one.Replace("ASK_SOURCES_CANARY_PROMPT_9f3a", "[canary]", StringComparison.Ordinal);
        if (one.Length > 500) one = one[^500..];
        return one;
    }

    static string Refusal() =>
        """{"ok":false,"answered":false,"refusal":"verification_failed","message":"The sources tool failed closed. No fact has been invented.","points":[],"citations":[],"flags":[],"provider":"mock"}""";
}

public sealed record EngineCall(string Json, string? Problem);
