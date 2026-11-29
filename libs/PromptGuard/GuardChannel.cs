namespace TheBigIdeas.PromptGuard;

/// <summary>
/// Which kind of text is being screened. The same phrase can matter in a
/// question and be ordinary inside a stored quotation, so the channel is part
/// of the call.
/// </summary>
public enum GuardChannel
{
    /// <summary>Text a person typed, such as an ask-the-sources question.</summary>
    UserInput = 0,

    /// <summary>Text from a page, a file, or a search result. Treat it as data.</summary>
    RetrievedText = 1,
}
