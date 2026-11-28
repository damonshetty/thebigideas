using System.Runtime.CompilerServices;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;

namespace RankExplainer;

/// <summary>
/// Deterministic stand-in for a chat model. It reads the stored JSON from the
/// prompt and writes the model wording. It does not call a network and it has no key.
/// </summary>
public sealed class MockRankChatCompletionService : IChatCompletionService
{
    public const string InputMarker = "STORED_INPUT_JSON\n";

    public IReadOnlyDictionary<string, object?> Attributes { get; } =
        new Dictionary<string, object?> { ["provider"] = "mock" };

    public Task<IReadOnlyList<ChatMessageContent>> GetChatMessageContentsAsync(
        ChatHistory chatHistory,
        PromptExecutionSettings? executionSettings = null,
        Kernel? kernel = null,
        CancellationToken cancellationToken = default)
    {
        var text = Explain(chatHistory);
        IReadOnlyList<ChatMessageContent> messages = new[] { new ChatMessageContent(AuthorRole.Assistant, text) };
        return Task.FromResult(messages);
    }

    public async IAsyncEnumerable<StreamingChatMessageContent> GetStreamingChatMessageContentsAsync(
        ChatHistory chatHistory,
        PromptExecutionSettings? executionSettings = null,
        Kernel? kernel = null,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        yield return new StreamingChatMessageContent(AuthorRole.Assistant, Explain(chatHistory));
        await Task.CompletedTask;
    }

    public static string Explain(ChatHistory chatHistory)
    {
        var user = chatHistory.LastOrDefault(m => m.Role == AuthorRole.User)?.Content ?? "";
        var marker = user.IndexOf(InputMarker, StringComparison.Ordinal);
        if (marker < 0)
            throw new RankInputException("The mock chat service was not given stored score input.");
        var json = user[(marker + InputMarker.Length)..].Trim();
        return ModelExplanation.Render(RankInput.Parse(json));
    }
}
