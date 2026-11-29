namespace RankExplainer;

/// <summary>
/// Which chat service to use. Mock is the default. Azure is selected only when
/// RANK_EXPLAINER_PROVIDER is exactly "azure", and even then it refuses unless
/// the endpoint, key and deployment are all set. The key is never copied into an error.
/// </summary>
public sealed record ExplainerSettings(
    string Provider,
    string? Endpoint,
    string? ApiKey,
    string? Deployment,
    string? ApiVersion)
{
    public bool UseAzure => string.Equals(Provider, "azure", StringComparison.OrdinalIgnoreCase);

    public static ExplainerSettings Mock { get; } = new("mock", null, null, null, null);

    public static ExplainerSettings FromEnvironment(IReadOnlyDictionary<string, string?> env)
    {
        var provider = Value(env, "RANK_EXPLAINER_PROVIDER") ?? "mock";
        if (!provider.Equals("mock", StringComparison.OrdinalIgnoreCase)
            && !provider.Equals("azure", StringComparison.OrdinalIgnoreCase))
        {
            throw new ExplainerConfigException(
                $"RANK_EXPLAINER_PROVIDER must be mock or azure. Refusing \"{provider}\".");
        }

        return new ExplainerSettings(
            provider.ToLowerInvariant(),
            Value(env, "AZURE_OPENAI_ENDPOINT"),
            Value(env, "AZURE_OPENAI_API_KEY"),
            Value(env, "AZURE_OPENAI_DEPLOYMENT"),
            Value(env, "AZURE_OPENAI_API_VERSION"));
    }

    public IReadOnlyList<string> MissingAzureSettings()
    {
        var missing = new List<string>();
        if (string.IsNullOrWhiteSpace(Endpoint)) missing.Add("AZURE_OPENAI_ENDPOINT");
        if (string.IsNullOrWhiteSpace(ApiKey)) missing.Add("AZURE_OPENAI_API_KEY");
        if (string.IsNullOrWhiteSpace(Deployment)) missing.Add("AZURE_OPENAI_DEPLOYMENT");
        return missing;
    }

    static string? Value(IReadOnlyDictionary<string, string?> env, string name)
    {
        if (!env.TryGetValue(name, out var value)) return null;
        var trimmed = value?.Trim();
        return string.IsNullOrEmpty(trimmed) ? null : trimmed;
    }
}

public sealed class ExplainerConfigException : InvalidOperationException
{
    public ExplainerConfigException(string message) : base(message) { }
}
