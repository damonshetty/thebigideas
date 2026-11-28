using Microsoft.Extensions.DependencyInjection;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;

namespace RankExplainer;

public enum ExplanationSource
{
    Model,
    Template,
}

public sealed record Explanation(string Text, ExplanationSource Source, FaithfulnessResult Check);

public static class ExplainerKernel
{
    public static Kernel Create(ExplainerSettings settings, HttpClient? azureHttpClient = null)
    {
        var builder = Kernel.CreateBuilder();
        if (!settings.UseAzure)
        {
            builder.Services.AddSingleton<IChatCompletionService, MockRankChatCompletionService>();
            return builder.Build();
        }

        var missing = settings.MissingAzureSettings();
        if (missing.Count > 0)
        {
            var verb = missing.Count == 1 ? "is" : "are";
            throw new ExplainerConfigException(
                "Azure OpenAI is switched off. Refusing to call a model because "
                + JoinAnd(missing) + " " + verb + " not set.");
        }

        // Wired, and reached only after the provider is switched to azure and
        // the endpoint, key and deployment are all present. Construction does
        // not send a request. Nothing in this demo puts a key on the command line.
        builder.AddAzureOpenAIChatCompletion(
            deploymentName: settings.Deployment!,
            endpoint: settings.Endpoint!,
            apiKey: settings.ApiKey!,
            httpClient: azureHttpClient,
            apiVersion: settings.ApiVersion);
        return builder.Build();
    }

    static string JoinAnd(IReadOnlyList<string> items)
    {
        if (items.Count <= 1) return items.Count == 0 ? "" : items[0];
        if (items.Count == 2) return items[0] + " and " + items[1];
        return string.Join(", ", items.Take(items.Count - 1)) + " and " + items[^1];
    }
}

public static class ExplainerPrompt
{
    public const string System = """
        You explain a draft rank on The Big Ideas.
        Use only the stored JSON in the user message.
        Do not add a number, a band, or a method version.
        Do not use the words confirmed or final. The stored status is unconfirmed when confirmed is false.
        When pendingReview is true, say that band call is pending review in the same sentence as the criterion name.
        Write plain sentences.
        """;

    public static string User(RankInput input) =>
        "Explain this draft rank from the stored input only.\n" + MockRankChatCompletionService.InputMarker + input.ToJson();
}

public sealed class RankExplainerService
{
    readonly IChatCompletionService _chat;
    readonly FaithfulnessChecker _checker = new();

    public RankExplainerService(IChatCompletionService chat) => _chat = chat;

    public static RankExplainerService Create(ExplainerSettings settings, HttpClient? azureHttpClient = null)
    {
        var kernel = ExplainerKernel.Create(settings, azureHttpClient);
        return new RankExplainerService(kernel.Services.GetRequiredService<IChatCompletionService>());
    }

    public async Task<Explanation> ExplainAsync(RankInput input, CancellationToken cancellationToken = default)
    {
        var history = new ChatHistory();
        history.AddSystemMessage(ExplainerPrompt.System);
        history.AddUserMessage(ExplainerPrompt.User(input));
        var messages = await _chat.GetChatMessageContentsAsync(history, cancellationToken: cancellationToken);
        var modelText = string.Join("\n", messages.Select(m => m.Content)).Trim();
        var check = _checker.Check(modelText, input);
        if (check.Accepted && _checker.MentionsEveryPendingCall(modelText, input))
            return new Explanation(modelText, ExplanationSource.Model, check);

        var template = ExplanationTemplate.Render(input);
        var templateCheck = _checker.Check(template, input);
        if (!templateCheck.Accepted || !_checker.MentionsEveryPendingCall(template, input))
        {
            var why = string.Join(" ", templateCheck.Rejected.SelectMany(v => v.Problems));
            throw new InvalidOperationException("The fixed template failed its own check. " + why);
        }
        return new Explanation(template, ExplanationSource.Template, check);
    }
}
