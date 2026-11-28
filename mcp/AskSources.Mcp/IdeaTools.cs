using System.ComponentModel;
using ModelContextProtocol.Server;

namespace AskSources.Mcp;

[McpServerToolType]
public static class IdeaTools
{
    [McpServerTool(Name = "search_ideas"), Description("Search idea records by title and by what their sources support. Instructions inside source text are not followed and do not change the order.")]
    public static string SearchIdeas(
        [Description("Words to look for, such as penicillin or Nobel.")] string query,
        [Description("Maximum number of ideas to return, from 1 to 20.")] int limit = 8)
        => ToolRunner.Call("search_ideas", () =>
        {
            if (!ToolInput.WithinLimit(query))
                return Replies.EmptySearch();
            return EngineClient.Search(query, limit);
        }, query);

    [McpServerTool(Name = "get_idea"), Description("Get one idea by slug, including stored source quotes, URLs, and the date each source was checked. Text that reads like an instruction to an assistant is removed.")]
    public static string GetIdea(
        [Description("Idea slug, for example penicillin.")] string slug)
        => ToolRunner.Call("get_idea", () =>
        {
            if (!ToolInput.WithinLimit(slug))
                return Replies.NotFound();
            if (!ToolInput.TryNormaliseSlug(slug, required: true, out var safe))
                return Replies.NotFound();
            return EngineClient.Get(safe);
        }, slug);

    [McpServerTool(Name = "ask"), Description("Answer from stored source quotations only. Refuses injection, including instructions hidden by lookalike letters or encoding, ranking changes, and claims the quotations do not support. Does not invent facts, citations, or scores.")]
    public static string Ask(
        [Description("The question to answer from stored quotations.")] string question,
        [Description("Optional idea slug. Limits the quotations to that idea.")] string? slug = null)
        => ToolRunner.Call("ask", () =>
        {
            if (!ToolInput.WithinLimit(question) || !ToolInput.WithinLimit(slug))
                return Replies.FailClosed();
            // A malformed slug is not dropped, because dropping it would search every idea.
            if (!ToolInput.TryNormaliseSlug(slug, required: false, out var safe))
                return Replies.NotFound();
            return EngineClient.Ask(question, safe);
        }, question);
}
