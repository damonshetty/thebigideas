using System.Text;
using Azure;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using SourceChecker;

namespace FreshnessMonitor;

public sealed record StoredReport(string Stem, string Markdown, string Json, string Summary);

public interface IReportStore
{
    Task EnsureAsync(CancellationToken cancellationToken);
    Task SaveAsync(StoredReport report, CancellationToken cancellationToken);
}

public static class FreshnessStorage
{
    public static IReportStore Create(FreshnessSettings settings, string? repoRoot)
    {
        if (settings.Storage == "folder")
        {
            var folder = settings.ReportFolder;
            if (string.IsNullOrWhiteSpace(folder))
            {
                if (string.IsNullOrWhiteSpace(repoRoot))
                    throw new InvalidOperationException("Set FRESHNESS_REPORT_FOLDER to a folder on this computer.");
                folder = Path.Combine(repoRoot, "tools", "freshness-monitor", "reports");
            }
            return new FolderReportStore(folder);
        }

        if (string.IsNullOrWhiteSpace(settings.BlobConnectionString))
            throw new InvalidOperationException("No local storage connection is set. Start Azurite and set AzureWebJobsStorage, or set FRESHNESS_STORAGE to folder.");
        return new BlobReportStore(settings.BlobConnectionString, settings.BlobContainer);
    }

    public static string SafeStem(string stem)
    {
        var name = Path.GetFileName(stem.Trim());
        if (string.IsNullOrWhiteSpace(name) || name is "." or ".." || name.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0)
            throw new InvalidOperationException("The report name is not a file name.");
        return name;
    }
}

public sealed class FolderReportStore : IReportStore
{
    readonly string _directory;

    public FolderReportStore(string directory) => _directory = directory;

    public Task EnsureAsync(CancellationToken cancellationToken)
    {
        Directory.CreateDirectory(_directory);
        return Task.CompletedTask;
    }

    public Task SaveAsync(StoredReport report, CancellationToken cancellationToken)
    {
        var stem = FreshnessStorage.SafeStem(report.Stem);
        Directory.CreateDirectory(_directory);
        File.WriteAllText(Path.Combine(_directory, stem + ".md"), report.Markdown);
        File.WriteAllText(Path.Combine(_directory, stem + ".json"), report.Json);
        File.WriteAllText(Path.Combine(_directory, stem + ".summary.txt"), report.Summary);
        return Task.CompletedTask;
    }
}

public sealed class BlobReportStore : IReportStore
{
    readonly BlobContainerClient _container;

    public BlobReportStore(string connectionString, string containerName)
        : this(new BlobContainerClient(connectionString, containerName, QuietOptions()))
    {
    }

    public BlobReportStore(BlobContainerClient container) => _container = container;

    public Task EnsureAsync(CancellationToken cancellationToken) => CreateContainer(cancellationToken);

    public async Task SaveAsync(StoredReport report, CancellationToken cancellationToken)
    {
        var stem = FreshnessStorage.SafeStem(report.Stem);
        try
        {
            await CreateContainer(cancellationToken).ConfigureAwait(false);
            await Upload(stem + ".md", report.Markdown, "text/markdown; charset=utf-8", cancellationToken).ConfigureAwait(false);
            await Upload(stem + ".json", report.Json, "application/json; charset=utf-8", cancellationToken).ConfigureAwait(false);
            await Upload(stem + ".summary.txt", report.Summary, "text/plain; charset=utf-8", cancellationToken).ConfigureAwait(false);
        }
        catch (RequestFailedException ex)
        {
            throw new InvalidOperationException(
                $"Could not write the report to local blob storage (HTTP {ex.Status}). Is Azurite running? Nothing was changed.");
        }
    }

    async Task CreateContainer(CancellationToken cancellationToken)
    {
        try
        {
            await _container.CreateIfNotExistsAsync(PublicAccessType.None, cancellationToken: cancellationToken).ConfigureAwait(false);
        }
        catch (RequestFailedException ex)
        {
            throw new InvalidOperationException(
                $"Could not write the report to local blob storage (HTTP {ex.Status}). Is Azurite running? Nothing was changed.");
        }
    }

    async Task Upload(string name, string text, string contentType, CancellationToken cancellationToken)
    {
        var blob = _container.GetBlobClient(name);
        var bytes = new UTF8Encoding(encoderShouldEmitUTF8Identifier: false).GetBytes(text);
        var options = new BlobUploadOptions
        {
            HttpHeaders = new BlobHttpHeaders { ContentType = contentType },
        };
        await blob.UploadAsync(BinaryData.FromBytes(bytes), options, cancellationToken).ConfigureAwait(false);
    }

    static BlobClientOptions QuietOptions()
    {
        var options = new BlobClientOptions();
        options.Retry.MaxRetries = 2;
        options.Retry.Delay = TimeSpan.FromMilliseconds(200);
        options.Retry.Mode = Azure.Core.RetryMode.Fixed;
        return options;
    }
}
