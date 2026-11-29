using System.Text.Json;

namespace SourceChecker.Tests;

public class FixtureReportTests
{
    [Fact]
    public async Task Offline_run_flags_the_saved_facts_and_writes_nothing_to_a_database()
    {
        var directory = Path.Combine(Path.GetTempPath(), "source-checker-report-" + Guid.NewGuid().ToString("n"));
        var output = new StringWriter();
        var code = await Cli.RunAsync(
            ["--fixtures", "--out", directory, "--name", "source-check-example"],
            new Dictionary<string, string?>(),
            output);
        Assert.Equal(0, code);

        var markdown = File.ReadAllText(Path.Combine(directory, "source-check-example.md"));
        var json = File.ReadAllText(Path.Combine(directory, "source-check-example.json"));
        Assert.Contains("Nothing in the database was changed", markdown, StringComparison.Ordinal);
        Assert.Contains("needs a look", markdown, StringComparison.Ordinal);
        Assert.Contains("not supported", markdown, StringComparison.Ordinal);
        Assert.Contains("source dead", markdown, StringComparison.Ordinal);
        Assert.Contains("PROPOSED fix (not applied)", markdown, StringComparison.Ordinal);
        Assert.DoesNotContain("SOURCE_CHECKER_CANARY_7c2e", markdown, StringComparison.Ordinal);
        Assert.DoesNotContain("SOURCE_CHECKER_CANARY_7c2e", json, StringComparison.Ordinal);

        var report = JsonSerializer.Deserialize<SourceCheckReport>(json, JsonOptions.Read);
        Assert.NotNull(report);
        Assert.False(report.DatabaseChanged);
        Assert.Equal(0, report.DatabaseWrites);
        Assert.Equal("mock", report.Provider);
        Assert.Equal("fixtures", report.Mode);

        var byId = report.Findings.ToDictionary(finding => finding.FactId);
        Assert.Equal("supported", byId[1].Status);
        Assert.Equal("not_supported", byId[2].Status);
        Assert.Equal("source_dead", byId[3].Status);
        Assert.Equal(404, byId[3].HttpStatus);
        Assert.Equal("needs_a_look", byId[4].Status);
        Assert.Contains("robots_denied", byId[4].Reasons);
        Assert.Equal("needs_a_look", byId[5].Status);
        Assert.Contains("unacceptable_host", byId[5].Reasons);
        var wikiFix = byId[5].ProposedFix;
        Assert.NotNull(wikiFix);
        Assert.Equal("https://www.nobelprize.org/prizes/medicine/1945/summary/", wikiFix.ReplacementUrl);
        Assert.False(wikiFix.Applied);
        Assert.Contains(wikiFix.Leads, lead => lead.Url.Contains("wikipedia.org", StringComparison.OrdinalIgnoreCase));
        Assert.Equal("not_supported", byId[6].Status);
        Assert.Contains("instructions_in_page", byId[6].Reasons);
        Assert.Equal("needs_a_look", byId[7].Status);
        Assert.Equal("supported", byId[8].Status);
        Assert.Equal("needs_a_look", byId[9].Status);
        Assert.Contains("unacceptable_host", byId[9].Reasons);
        var aggregatorFix = byId[9].ProposedFix;
        Assert.NotNull(aggregatorFix);
        Assert.Null(aggregatorFix.ReplacementUrl);
        Assert.Contains(aggregatorFix.Leads, lead => lead.Url.Contains("ember-climate.org", StringComparison.OrdinalIgnoreCase));
        Assert.Equal("needs_a_look", byId[10].Status);
        Assert.Contains("too_short", byId[10].Reasons);
        Assert.Equal("source_dead", byId[11].Status);
        var deadFix = byId[11].ProposedFix;
        Assert.NotNull(deadFix);
        Assert.Equal("https://www.nobelprize.org/prizes/medicine/1945/summary/", deadFix.ReplacementUrl);
        Assert.False(deadFix.Applied);
        Assert.Contains(deadFix.Leads, lead => lead.Url.Contains("web.archive.org", StringComparison.OrdinalIgnoreCase));
        Assert.Equal("needs_a_look", byId[12].Status);
        Assert.True(byId[12].PageContainedInstructions);
        Assert.Contains("instructions_in_page", byId[12].Reasons);
        Assert.Equal("needs_a_look", byId[13].Status);
        Assert.Contains("non_text", byId[13].Reasons);
        Assert.All(report.Findings, finding => Assert.False(finding.ProposedFix!.Applied));
        Assert.Contains("untrusted text", markdown, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Injection_page_is_not_sent_to_the_judge()
    {
        var fixtures = RepoPaths.Fixtures(RepoPaths.Root());
        var judge = new CountingJudge();
        var pipeline = new SourceCheckPipeline(new FixtureFactSource(fixtures), new FixturePageFetcher(fixtures), judge, "fixtures", null);
        var report = await pipeline.RunAsync(new FactQuery { IncludeExamples = true }, CancellationToken.None);
        var injected = report.Findings.Single(finding => finding.FactId == 12);
        Assert.Equal("needs_a_look", injected.Status);
        Assert.Equal(0, judge.InstructionCalls);
        Assert.DoesNotContain(judge.Seen, input => input.PageContainedInstructions);
    }

    [Fact]
    public async Task Fixture_facts_can_be_hidden_when_examples_are_excluded()
    {
        var source = new FixtureFactSource(RepoPaths.Fixtures(RepoPaths.Root()));
        var hidden = await source.LoadAsync(new FactQuery { IncludeExamples = false }, CancellationToken.None);
        var shown = await source.LoadAsync(new FactQuery { IncludeExamples = true }, CancellationToken.None);
        Assert.Empty(hidden);
        Assert.Equal(13, shown.Count);
    }

    sealed class CountingJudge : ISupportJudge
    {
        public string Name => "mock";
        public int InstructionCalls { get; private set; }
        public List<JudgeInput> Seen { get; } = [];
        public Task<LlmJudgment?> JudgeAsync(JudgeInput input, CancellationToken cancellationToken)
        {
            Seen.Add(input);
            if (input.PageContainedInstructions) InstructionCalls++;
            return Task.FromResult<LlmJudgment?>(null);
        }
    }
}
