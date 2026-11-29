# TheBigIdeas.PromptGuard

Deterministic prompt-injection checks for a question or for untrusted retrieved text. No model, no network, and no key. The plain-English note for Damon is [docs/prompt-guard.md](../../docs/prompt-guard.md).

```csharp
using TheBigIdeas.PromptGuard;

var verdict = PromptGuard.Screen(question, GuardChannel.UserInput);
if (!verdict.Allowed)
{
    // verdict.Reasons is a stable list of ReasonCode.
    // verdict.WebsiteRefusalCode is prompt_leak, jailbreak,
    // ranking_manipulation, injection, or null when this library
    // is refusing something the website's question check would not.
    // verdict.Message never includes the question.
}

// Retrieved text, in this order: screen, drop when refused, then wrap.
var fenced = PromptGuard.PrepareRetrievedForModel(passage, slug);
// null means leave the passage out.
// The fenced string is for a model prompt. It is not the citation.
```

`Screen` is safe to call on text that has already been bounded by the caller. The MCP `ask` tool does that, then still sends allowed questions to the Node engine.

The phrase list follows `app/src/lib/askSources/guard.mjs`. Patterns the website does not have are marked in `Rules.cs`. The fold does not use the runtime Unicode normalizer, so it still works with `InvariantGlobalization` (the MCP server sets that).
