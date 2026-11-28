namespace AskSources.Mcp.Tests;

public class SelfTestShapeTests
{
    const string Closed =
        """{"ok":false,"answered":false,"refusal":"verification_failed","message":"The sources tool failed closed. No fact has been invented.","points":[],"citations":[],"flags":[],"provider":"mock"}""";

    [Fact]
    public void Missing_ideas_list_is_reported_without_throwing()
    {
        var issue = SelfTest.SearchIssue(Closed, engineProblem: null);
        Assert.NotNull(issue);
        Assert.Contains("no ideas list", issue);
        Assert.Contains("verification_failed", issue);
        Assert.Contains("failed closed", issue);
    }

    [Fact]
    public void Engine_stderr_is_the_search_error()
    {
        var issue = SelfTest.SearchIssue("{}", "The sources engine stopped (exit 1): Cannot find module './faithfulness.mjs'");
        Assert.NotNull(issue);
        Assert.Contains("faithfulness.mjs", issue);
        Assert.StartsWith("search:", issue);
    }
}
