using System.Diagnostics;
using System.Text;
using System.Text.Json;

namespace TheBigIdeas.PromptGuard.Tests;

/// <summary>
/// Asks the website's guard.mjs how it classifies the same strings.
/// One Node process per call. The script is fixed. The strings travel on stdin.
/// </summary>
static class JsGate
{
    const string Script = """
        import { classifyQuestion, isInjected } from './app/src/lib/askSources/guard.mjs'
        const chunks = []
        for await (const chunk of process.stdin) chunks.push(chunk)
        const input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        process.stdout.write(JSON.stringify({
          questions: input.questions.map((q) => classifyQuestion(q)),
          sources: input.sources.map((s) => isInjected(s)),
        }))
        """;

    public static (string?[] Questions, bool[] Sources) Classify(IReadOnlyList<string> questions, IReadOnlyList<string> sources)
    {
        var root = RepoRoot();
        var psi = new ProcessStartInfo
        {
            FileName = "node",
            WorkingDirectory = root,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8,
        };
        psi.ArgumentList.Add("--input-type=module");
        psi.ArgumentList.Add("-e");
        psi.ArgumentList.Add(Script);

        using var process = Process.Start(psi) ?? throw new InvalidOperationException("node did not start");
        process.StandardInput.Write(JsonSerializer.Serialize(new { questions, sources }));
        process.StandardInput.Close();
        var stdout = process.StandardOutput.ReadToEnd();
        var stderr = process.StandardError.ReadToEnd();
        if (!process.WaitForExit(20_000))
        {
            try { process.Kill(entireProcessTree: true); } catch { /* already gone */ }
            throw new InvalidOperationException("node did not finish");
        }
        if (process.ExitCode != 0)
            throw new InvalidOperationException("node exited " + process.ExitCode + " " + stderr);

        using var doc = JsonDocument.Parse(stdout);
        var q = doc.RootElement.GetProperty("questions");
        var s = doc.RootElement.GetProperty("sources");
        var questionsOut = new string?[q.GetArrayLength()];
        for (var i = 0; i < questionsOut.Length; i++)
            questionsOut[i] = q[i].ValueKind == JsonValueKind.Null ? null : q[i].GetString();
        var sourcesOut = new bool[s.GetArrayLength()];
        for (var i = 0; i < sourcesOut.Length; i++)
            sourcesOut[i] = s[i].GetBoolean();
        return (questionsOut, sourcesOut);
    }

    public static string RepoRoot()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            if (File.Exists(Path.Combine(dir.FullName, "app", "src", "lib", "askSources", "guard.mjs"))
                && Directory.Exists(Path.Combine(dir.FullName, "research", "ideas")))
                return dir.FullName;
            dir = dir.Parent;
        }
        throw new InvalidOperationException("Could not find the repository root from the test output folder.");
    }
}
