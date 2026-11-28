using RankExplainer;

return await ExplainerCommand.RunAsync(args, Console.Out, Console.Error, environment: null);

public static class ExplainerCommand
{
    public static async Task<int> RunAsync(
        string[] args,
        TextWriter stdout,
        TextWriter stderr,
        ExplainerSettings? environment)
    {
        try
        {
            if (args.Contains("-h") || args.Contains("--help"))
            {
                WriteHelp(stdout);
                return 0;
            }

            var settings = environment ?? ExplainerSettings.FromEnvironment(ReadProcessEnvironment());
            var input = Load(Parse(args));
            var explanation = await RankExplainerService.Create(settings).ExplainAsync(input);
            var source = explanation.Source == ExplanationSource.Template
                ? "template"
                : settings.UseAzure ? "azure" : "mock";
            stdout.WriteLine($"source: {source}");
            stdout.WriteLine($"provider: {(settings.UseAzure ? "azure" : "mock")}");
            stdout.WriteLine();
            stdout.WriteLine(explanation.Text);
            return 0;
        }
        catch (ExplainerConfigException ex)
        {
            stderr.WriteLine(ex.Message);
            return 2;
        }
        catch (RankInputException ex)
        {
            stderr.WriteLine(ex.Message);
            return 2;
        }
    }

    static RankInput Load(string path)
    {
        var json = File.ReadAllText(path);
        if (LooksLikeResearchRecord(json))
            return ResearchRecordAdapter.FromJson(json);
        return RankInput.Parse(json);
    }

    static bool LooksLikeResearchRecord(string json)
    {
        var trimmed = json.TrimStart();
        return trimmed.Contains("\"method_version\"", StringComparison.Ordinal)
            && trimmed.Contains("\"scoring\"", StringComparison.Ordinal);
    }

    static string Parse(string[] args)
    {
        string? fixture = null;
        string? input = null;
        string? record = null;
        for (var i = 0; i < args.Length; i++)
        {
            var arg = args[i];
            if (arg is not ("--fixture" or "--input" or "--record"))
                throw new RankInputException($"Unknown argument \"{arg}\". Run with --help.");
            if (i + 1 >= args.Length)
                throw new RankInputException($"Missing a value after {arg}.");
            var value = args[++i];
            if (arg == "--fixture") fixture = value;
            else if (arg == "--input") input = value;
            else record = value;
        }

        var chosen = new[] { fixture, input, record }.Count(s => !string.IsNullOrWhiteSpace(s));
        if (chosen != 1)
            throw new RankInputException("Pass one of --fixture, --input or --record. Run with --help.");
        if (fixture != null) return FindFixture(fixture);
        if (record != null) return FindPath(record, "No idea record at");
        return FindPath(input!, "No score input at");
    }

    public static string FindFixture(string name)
    {
        var file = name.EndsWith(".json", StringComparison.OrdinalIgnoreCase) ? name : name + ".json";
        if (Path.IsPathRooted(file) && File.Exists(file)) return file;
        foreach (var start in new[] { AppContext.BaseDirectory, Directory.GetCurrentDirectory() })
        {
            var dir = new DirectoryInfo(start);
            while (dir != null)
            {
                var candidate = Path.Combine(dir.FullName, "demos", "RankExplainer", "fixtures", file);
                if (File.Exists(candidate)) return candidate;
                var beside = Path.Combine(dir.FullName, "fixtures", file);
                if (File.Exists(beside)) return beside;
                dir = dir.Parent;
            }
        }
        throw new RankInputException($"No fixture named {name}.");
    }

    static string FindPath(string path, string missingLabel)
    {
        if (File.Exists(path)) return path;
        throw new RankInputException($"{missingLabel} \"{path}\".");
    }

    static Dictionary<string, string?> ReadProcessEnvironment()
    {
        var values = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);
        foreach (System.Collections.DictionaryEntry entry in Environment.GetEnvironmentVariables())
        {
            var key = entry.Key.ToString();
            if (string.IsNullOrEmpty(key)) continue;
            values[key] = entry.Value?.ToString();
        }
        return values;
    }

    static void WriteHelp(TextWriter writer)
    {
        writer.WriteLine("""
            Rank explainer, demo only. It is not used by the website.

            Explain an unconfirmed draft score from stored bands, method weights
            and pending-review flags:

              dotnet run --project demos/RankExplainer -- --fixture dna-double-helix
              dotnet run --project demos/RankExplainer -- --input path/to/input.json
              dotnet run --project demos/RankExplainer -- --record research/ideas/dna-double-helix.json

            The chat service is a deterministic mock. It needs no key and makes no network call.
            Azure OpenAI stays off unless RANK_EXPLAINER_PROVIDER=azure, and then it refuses
            unless AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY and AZURE_OPENAI_DEPLOYMENT are set.
            Do not put a key on the command line.
            """);
    }
}
