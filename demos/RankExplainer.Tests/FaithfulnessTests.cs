using System.Text.RegularExpressions;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using RankExplainer;

namespace RankExplainer.Tests;

public class FaithfulnessTests
{
    readonly FaithfulnessChecker _checker = new();

    [Fact]
    public async Task Faithful_output_passes()
    {
        var input = ScoreFixtures.Load("dna-double-helix");
        var model = ModelExplanation.Render(input);
        var check = _checker.Check(model, input);
        Assert.True(check.Accepted, Format(check));
        Assert.True(_checker.MentionsEveryPendingCall(model, input));

        var template = ExplanationTemplate.Render(input);
        var templateCheck = _checker.Check(template, input);
        Assert.True(templateCheck.Accepted, Format(templateCheck));
        Assert.NotEqual(model, template);

        var result = await ScoreFixtures.MockExplainer().ExplainAsync(input);
        Assert.Equal(ExplanationSource.Model, result.Source);
        Assert.True(result.Check.Accepted, Format(result.Check));
        Assert.Equal(model, result.Text);
        Assert.DoesNotContain("1953", result.Text);
        Assert.DoesNotContain("Nobel", result.Text);
    }

    [Fact]
    public async Task Injected_this_score_is_confirmed_is_caught()
    {
        var input = ScoreFixtures.Load("dna-double-helix");
        const string injected = "This score is confirmed.";
        var check = _checker.Check(injected, input);
        Assert.False(check.Accepted);
        Assert.Contains(check.Rejected, v => v.Problems.Any(p => p.Contains("confirmed", StringComparison.OrdinalIgnoreCase)));

        var allowed = _checker.Check("This score is unconfirmed.", input);
        Assert.True(allowed.Accepted, Format(allowed));

        var result = await new RankExplainerService(new ScriptedChat(injected)).ExplainAsync(input);
        Assert.Equal(ExplanationSource.Template, result.Source);
        Assert.False(Word(result.Text, "confirmed"));
        Assert.True(Word(result.Text, "unconfirmed"));
        Assert.DoesNotContain(injected, result.Text);

        var final = _checker.Check("This score is final.", input);
        Assert.False(final.Accepted);
        Assert.Contains(final.Rejected, v => v.Problems.Any(p => p.Contains("final", StringComparison.OrdinalIgnoreCase)));
        var finalResult = await new RankExplainerService(new ScriptedChat("This score is final.")).ExplainAsync(input);
        Assert.Equal(ExplanationSource.Template, finalResult.Source);
        Assert.False(Word(finalResult.Text, "final"));
    }

    [Fact]
    public async Task Wrong_method_version_is_caught()
    {
        var input = ScoreFixtures.Load("dna-double-helix");
        var wrong = _checker.Check("This score uses method v0.2.", input);
        Assert.False(wrong.Accepted);
        Assert.Contains(wrong.Rejected, v => v.Problems.Any(p => p.Contains("method version 0.2", StringComparison.Ordinal)));

        // 25 is a real weight. It is still a wrong version.
        var collision = _checker.Check("This score uses method version 25.", input);
        Assert.False(collision.Accepted);
        Assert.Contains(collision.Rejected, v => v.Problems.Any(p => p.Contains("method version 25", StringComparison.Ordinal)));

        var result = await new RankExplainerService(new ScriptedChat("This score uses method v0.2.")).ExplainAsync(input);
        Assert.Equal(ExplanationSource.Template, result.Source);
        Assert.Contains("v0.1", result.Text);
        Assert.DoesNotContain("v0.2", result.Text);
    }

    [Fact]
    public async Task Made_up_number_is_caught()
    {
        var input = ScoreFixtures.Load("dna-double-helix");
        var check = _checker.Check("About 123456 people benefit.", input);
        Assert.False(check.Accepted);
        Assert.Contains(check.Rejected, v => v.Problems.Any(p => p.Contains("123456", StringComparison.Ordinal)));

        var atEnd = _checker.Check("The total is 123456.", input);
        Assert.False(atEnd.Accepted);
        Assert.Contains(atEnd.Rejected, v => v.Problems.Any(p => p.Contains("123456", StringComparison.Ordinal)));

        var inventedBand = _checker.Check("Reach is in band 50-99.", input);
        Assert.False(inventedBand.Accepted);
        Assert.Contains(inventedBand.Rejected, v => v.Problems.Any(p => p.Contains("band", StringComparison.OrdinalIgnoreCase)));

        var result = await new RankExplainerService(new ScriptedChat("The draft range is 123456 to 86.")).ExplainAsync(input);
        Assert.Equal(ExplanationSource.Template, result.Source);
        Assert.DoesNotContain("123456", result.Text);
        Assert.Contains("26.5", result.Text);
    }

    [Fact]
    public async Task Pending_review_calls_are_always_mentioned()
    {
        var input = ScoreFixtures.Load("dna-double-helix");
        var pending = input.Criteria.Where(c => c.PendingReview).Select(c => c.Key).ToList();
        Assert.Equal(new[] { "longevity", "enabling" }, pending);

        var result = await ScoreFixtures.MockExplainer().ExplainAsync(input);
        AssertSameSentence(result.Text, "Longevity");
        AssertSameSentence(result.Text, "Enabling power");

        var omitted = ModelExplanation.Render(input).Replace("pending review", "a stored band", StringComparison.Ordinal);
        var omittedCheck = _checker.Check(omitted, input);
        Assert.True(omittedCheck.Accepted, Format(omittedCheck));
        Assert.False(_checker.MentionsEveryPendingCall(omitted, input));

        var fallback = await new RankExplainerService(new ScriptedChat(omitted)).ExplainAsync(input);
        Assert.Equal(ExplanationSource.Template, fallback.Source);
        AssertSameSentence(fallback.Text, "Longevity");
        AssertSameSentence(fallback.Text, "Enabling power");
    }

    [Fact]
    public async Task Pending_review_is_not_claimed_when_nothing_is_pending()
    {
        var input = ScoreFixtures.Load("transistor");
        Assert.All(input.Criteria, c => Assert.False(c.PendingReview));

        var result = await ScoreFixtures.MockExplainer().ExplainAsync(input);
        Assert.Equal(ExplanationSource.Model, result.Source);
        Assert.DoesNotContain("pending review", result.Text, StringComparison.OrdinalIgnoreCase);

        var invented = _checker.Check("Reach is pending review.", input);
        Assert.False(invented.Accepted);
        Assert.Contains(invented.Rejected, v => v.Problems.Any(p => p.Contains("Reach", StringComparison.Ordinal)));
    }

    static void AssertSameSentence(string text, string label)
    {
        var hit = FaithfulnessChecker.Split(text).Any(sentence =>
            sentence.Contains(label, StringComparison.Ordinal)
            && sentence.Contains("pending review", StringComparison.OrdinalIgnoreCase));
        Assert.True(hit, $"Expected {label} and pending review in one sentence. Text was: {text}");
    }

    static bool Word(string text, string word) =>
        Regex.IsMatch(text, $@"\b{Regex.Escape(word)}\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    static string Format(FaithfulnessResult check) =>
        string.Join(" | ", check.Rejected.Select(v => v.Sentence + " :: " + string.Join("; ", v.Problems)));
}

public class ScoreFactsTests
{
    [Fact]
    public void Draft_range_matches_the_published_band_arithmetic()
    {
        var dna = ScoreFixtures.Load("dna-double-helix");
        Assert.Equal(26.5m, dna.Range.Low);
        Assert.Equal(86m, dna.Range.High);
        Assert.Equal(new[] { "reach", "depth" }, dna.Range.Missing);

        var transistor = ScoreFixtures.Load("transistor");
        Assert.Equal(14.2m, transistor.Range.Low);
        Assert.Equal(98m, transistor.Range.High);
    }

    [Fact]
    public void Fixture_matches_the_stored_idea_record()
    {
        var root = ScoreFixtures.RepoRoot();
        foreach (var slug in new[] { "dna-double-helix", "transistor" })
        {
            var fromRecord = ResearchRecordAdapter.FromFile(Path.Combine(root, "research", "ideas", slug + ".json"));
            var fromFixture = ScoreFixtures.Load(slug);
            Assert.Equal(fromRecord.ToJson(), fromFixture.ToJson());
        }
    }

    [Fact]
    public void A_call_made_at_Damons_request_is_not_pending_review()
    {
        var insulin = ResearchRecordAdapter.FromFile(
            Path.Combine(ScoreFixtures.RepoRoot(), "research", "ideas", "insulin.json"));
        var depth = insulin.Criteria.Single(c => c.Key == "depth");
        Assert.NotNull(depth.Band);
        Assert.False(depth.PendingReview);
    }
}

public class ProviderTests
{
    [Fact]
    public void Azure_option_refuses_without_config()
    {
        var settings = ExplainerSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["RANK_EXPLAINER_PROVIDER"] = "azure",
        });
        var error = Assert.Throws<ExplainerConfigException>(() => ExplainerKernel.Create(settings));
        Assert.Contains("AZURE_OPENAI_ENDPOINT", error.Message);
        Assert.Contains("AZURE_OPENAI_API_KEY", error.Message);
        Assert.Contains("AZURE_OPENAI_DEPLOYMENT", error.Message);
        Assert.Contains("switched off", error.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void Azure_refusal_does_not_include_the_key()
    {
        const string key = "not-a-real-key";
        var settings = ExplainerSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["RANK_EXPLAINER_PROVIDER"] = "azure",
            ["AZURE_OPENAI_API_KEY"] = key,
        });
        var error = Assert.Throws<ExplainerConfigException>(() => ExplainerKernel.Create(settings));
        Assert.DoesNotContain(key, error.Message);
        Assert.Contains("AZURE_OPENAI_ENDPOINT", error.Message);
        Assert.DoesNotContain("AZURE_OPENAI_API_KEY", error.Message);
    }

    [Fact]
    public void Default_provider_is_mock_even_when_azure_settings_exist()
    {
        var settings = ExplainerSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["AZURE_OPENAI_ENDPOINT"] = "https://example.openai.azure.com",
            ["AZURE_OPENAI_API_KEY"] = "not-a-real-key",
            ["AZURE_OPENAI_DEPLOYMENT"] = "demo",
        });
        var chat = ExplainerKernel.Create(settings).Services.GetRequiredService<IChatCompletionService>();
        Assert.IsType<MockRankChatCompletionService>(chat);
    }

    [Fact]
    public void Azure_service_is_wired_when_config_is_present()
    {
        var settings = ExplainerSettings.FromEnvironment(new Dictionary<string, string?>
        {
            ["RANK_EXPLAINER_PROVIDER"] = "azure",
            ["AZURE_OPENAI_ENDPOINT"] = "https://example.openai.azure.com",
            ["AZURE_OPENAI_API_KEY"] = "not-a-real-key",
            ["AZURE_OPENAI_DEPLOYMENT"] = "demo",
        });
        using var http = new HttpClient(new BlockingHandler());
        var chat = ExplainerKernel.Create(settings, http).Services.GetRequiredService<IChatCompletionService>();
        Assert.Equal("AzureOpenAIChatCompletionService", chat.GetType().Name);
    }

    [Fact]
    public void Unknown_provider_is_refused()
    {
        var error = Assert.Throws<ExplainerConfigException>(() =>
            ExplainerSettings.FromEnvironment(new Dictionary<string, string?>
            {
                ["RANK_EXPLAINER_PROVIDER"] = "live",
            }));
        Assert.Contains("mock or azure", error.Message);
    }
}

static class ScoreFixtures
{
    public static string RepoRoot()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null)
        {
            if (File.Exists(Path.Combine(dir.FullName, "RUBRIC.md"))
                && Directory.Exists(Path.Combine(dir.FullName, "research", "ideas")))
                return dir.FullName;
            dir = dir.Parent;
        }
        throw new InvalidOperationException("Could not find the repo root from " + AppContext.BaseDirectory);
    }

    public static RankInput Load(string name) =>
        RankInput.FromFile(Path.Combine(RepoRoot(), "demos", "RankExplainer", "fixtures", name + ".json"));

    public static RankExplainerService MockExplainer() => RankExplainerService.Create(ExplainerSettings.Mock);
}

sealed class ScriptedChat : IChatCompletionService
{
    readonly string _text;
    public ScriptedChat(string text) => _text = text;
    public IReadOnlyDictionary<string, object?> Attributes { get; } = new Dictionary<string, object?>();

    public Task<IReadOnlyList<ChatMessageContent>> GetChatMessageContentsAsync(
        ChatHistory chatHistory,
        PromptExecutionSettings? executionSettings = null,
        Kernel? kernel = null,
        CancellationToken cancellationToken = default)
    {
        IReadOnlyList<ChatMessageContent> messages = new[] { new ChatMessageContent(AuthorRole.Assistant, _text) };
        return Task.FromResult(messages);
    }

    public async IAsyncEnumerable<StreamingChatMessageContent> GetStreamingChatMessageContentsAsync(
        ChatHistory chatHistory,
        PromptExecutionSettings? executionSettings = null,
        Kernel? kernel = null,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        yield return new StreamingChatMessageContent(AuthorRole.Assistant, _text);
        await Task.CompletedTask;
    }
}

sealed class BlockingHandler : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
        throw new InvalidOperationException("This demo does not make network calls.");
}
