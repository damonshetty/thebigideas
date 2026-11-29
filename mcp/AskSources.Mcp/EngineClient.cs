using System.Diagnostics;
using System.Text;
using TheBigIdeas.PromptGuard;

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

    public static string Search(string? query, int limit)
    {
        var n = Math.Clamp(limit, 1, 20);
        return Run("search", ("query", query ?? ""), ("limit", n.ToString()));
    }

    public static string Get(string? slug) => Run("get", ("slug", slug ?? ""));

    public static string Ask(string? question, string? slug)
    {
        // Extra refusals only. Text the guard allows is still decided by the Node
        // engine, including off-topic questions, made-up citations, and empty asks.
        var verdict = PromptGuard.Screen(question, GuardChannel.UserInput);
        if (!verdict.Allowed)
            return Replies.GuardRefusal(verdict.WebsiteRefusalCode, verdict.Message);
        return Run("ask", ("question", question ?? ""), ("slug", slug ?? ""));
    }

    public static string Run(string command, params (string Name, string Value)[] args)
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
            psi.Environment["ASK_SOURCES_PROVIDER"] = "mock";
            psi.Environment["PORTFOLIO_MODE"] = "true";
            psi.Environment["ASK_SOURCES_ALLOW_LIVE"] = "false";
            psi.Environment.Remove("AZURE_OPENAI_API_KEY");
            // Ids only. The question stays an argument to the engine and is not copied here.
            Telemetry.ApplyChildTrace(psi);

            using var process = Process.Start(psi) ?? throw new InvalidOperationException("node did not start");
            var stdout = process.StandardOutput.ReadToEnd();
            process.StandardError.ReadToEnd();
            if (!process.WaitForExit(20_000))
            {
                try { process.Kill(entireProcessTree: true); } catch { /* already gone */ }
                return Refusal();
            }
            if (process.ExitCode != 0 || string.IsNullOrWhiteSpace(stdout)) return Refusal();
            return stdout.Trim();
        }
        catch
        {
            return Refusal();
        }
    }

    static string Refusal() =>
        """{"ok":false,"answered":false,"refusal":"verification_failed","message":"The sources tool failed closed. No fact has been invented.","points":[],"citations":[],"flags":[],"provider":"mock"}""";
}
