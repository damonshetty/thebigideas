namespace TheBigIdeas.AppHost;

/// <summary>
/// Container pins. Aspire stores the digest as hex and adds the sha256: prefix itself.
/// Tags are recorded so a person can see which build the digest is. They are not floating tags.
/// </summary>
public static class PinnedImages
{
    public const string PgVectorImage = "pgvector/pgvector";
    public const string PgVectorTag = "0.8.7-pg17-bookworm";
    public const string PgVectorDigestHex = "b513c48566e4777cd3370451400000c78eda6a08131d68f4c31d4a76f27bd8fd";

    public const string AzuriteImage = "mcr.microsoft.com/azure-storage/azurite";
    public const string AzuriteTag = "3.38.0";
    public const string AzuriteDigestHex = "c26024d62bf4a5b88a40968afd217234c00e1fc9a4790dc6105d1ca7979f6eec";

    public const string PostgresVolumeName = "thebigideas-pgdata";
    public const string AzuriteVolumeName = "thebigideas-azurite";

    public const int PostgresHostPort = 5544;
    public const int SiteHostPort = 3210;
    public const int McpHostPort = 8741;
    public const int ForbiddenOtlpGrpcPort = 4317;

    public const string PostgresUser = "postgres";
    public const string DatabaseName = "thebigideas";
}
