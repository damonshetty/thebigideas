namespace SourceChecker.Tests;

public class DatabaseGuardTests
{
    [Fact]
    public void Local_database_on_5544_is_forced_read_only()
    {
        var connection = ConnectionGuard.RequireReadOnly("postgresql://reader:super-secret@127.0.0.1:5544/thebigideas", false);
        Assert.Contains("Host=127.0.0.1", connection, StringComparison.Ordinal);
        Assert.Contains("Port=5544", connection, StringComparison.Ordinal);
        Assert.Contains("default_transaction_read_only=on", connection, StringComparison.Ordinal);

        var remote = ConnectionGuard.RequireReadOnly("Host=10.0.0.8;Port=5432;Username=reader;Database=thebigideas", true);
        Assert.Contains("default_transaction_read_only=on", remote, StringComparison.Ordinal);
    }

    [Fact]
    public void Remote_database_and_wrong_port_are_refused()
    {
        var remote = Assert.Throws<InvalidOperationException>(() =>
            ConnectionGuard.RequireReadOnly("postgresql://reader:super-secret@db.example.com:5544/thebigideas", false));
        Assert.DoesNotContain("super-secret", remote.Message, StringComparison.Ordinal);
        Assert.Contains("not on this machine", remote.Message, StringComparison.Ordinal);

        var port = Assert.Throws<InvalidOperationException>(() =>
            ConnectionGuard.RequireReadOnly("Host=127.0.0.1;Port=5432;Database=thebigideas", false));
        Assert.Contains("5544", port.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void Fact_query_is_a_single_read()
    {
        var sql = FactSql.SelectFacts;
        Assert.StartsWith("SELECT", sql.TrimStart(), StringComparison.Ordinal);
        Assert.Contains("FROM facts", sql, StringComparison.Ordinal);
        foreach (var word in new[] { "INSERT ", "UPDATE ", "DELETE ", "DROP ", "ALTER ", "TRUNCATE " })
            Assert.DoesNotContain(word, sql, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void Checker_source_has_no_statements_that_change_rows()
    {
        var root = RepoPaths.Root();
        var dir = Path.Combine(root, "tools", "source-checker", "src");
        var text = string.Join('\n', Directory.GetFiles(dir, "*.cs", SearchOption.AllDirectories).Select(File.ReadAllText));
        foreach (var word in new[] { "INSERT ", "UPDATE ", "DELETE ", "DROP ", "ALTER ", "TRUNCATE " })
            Assert.DoesNotContain(word, text, StringComparison.OrdinalIgnoreCase);
    }
}
