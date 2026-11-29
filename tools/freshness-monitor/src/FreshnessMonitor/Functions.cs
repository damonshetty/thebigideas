using System.Net;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using SourceChecker;

namespace FreshnessMonitor;

public static class LocalFunctions
{
    public static bool IsAllowed(IReadOnlyDictionary<string, string?> env)
    {
        if (HasValue(env, "WEBSITE_INSTANCE_ID")) return false;
        if (HasValue(env, "WEBSITE_SITE_NAME")) return false;
        if (string.Equals(Read(env, "AZURE_FUNCTIONS_ENVIRONMENT"), "Production", StringComparison.OrdinalIgnoreCase))
            return false;
        return true;
    }

    static bool HasValue(IReadOnlyDictionary<string, string?> env, string key) =>
        !string.IsNullOrWhiteSpace(Read(env, key));

    static string? Read(IReadOnlyDictionary<string, string?> env, string key) =>
        env.TryGetValue(key, out var value) ? value : null;
}

public sealed record FreshnessHttpResult(int StatusCode, string Body);

public static class FreshnessHttp
{
    public const string AzureRefusal =
        "This check runs on this computer only. It does not run in Azure.";

    public static async Task<FreshnessHttpResult> Execute(
        FreshnessSettings settings,
        IReadOnlyDictionary<string, string?> hostEnvironment,
        string? body,
        IFreshnessRunner runner,
        CancellationToken cancellationToken)
    {
        if (!LocalFunctions.IsAllowed(hostEnvironment))
            return new FreshnessHttpResult(403, AzureRefusal);
        if (body is { Length: > 4000 })
            return new FreshnessHttpResult(400, "The request body is too long.");

        var run = settings;
        if (!string.IsNullOrWhiteSpace(body))
        {
            try
            {
                run = settings.WithRequest(body);
            }
            catch (InvalidOperationException ex)
            {
                return new FreshnessHttpResult(400, ex.Message);
            }
        }

        try
        {
            var result = await runner.RunAsync(run, cancellationToken).ConfigureAwait(false);
            return new FreshnessHttpResult(200, result.Summary);
        }
        catch (InvalidOperationException ex)
        {
            return new FreshnessHttpResult(400, ex.Message);
        }
        catch (Exception)
        {
            return new FreshnessHttpResult(500, "The check failed before it could finish. Nothing was changed.");
        }
    }
}

public sealed class FreshnessTimerFunction
{
    readonly IFreshnessRunner _runner;
    readonly FreshnessSettings _settings;
    readonly ILogger<FreshnessTimerFunction> _logger;

    public FreshnessTimerFunction(IFreshnessRunner runner, FreshnessSettings settings, ILogger<FreshnessTimerFunction> logger)
    {
        _runner = runner;
        _settings = settings;
        _logger = logger;
    }

    [Function("FreshnessTimer")]
    public async Task Run([TimerTrigger("%FreshnessSchedule%")] TimerInfo timer, CancellationToken cancellationToken)
    {
        if (timer.IsPastDue)
            _logger.LogInformation("The scheduled freshness check is starting late.");
        var result = await ExecuteAsync(cancellationToken).ConfigureAwait(false);
        _logger.LogInformation("{Summary}", result.Summary);
    }

    public Task<FreshnessRunResult> ExecuteAsync(CancellationToken cancellationToken) =>
        _runner.RunAsync(_settings, cancellationToken);
}

public sealed class FreshnessHttpFunction
{
    readonly IFreshnessRunner _runner;
    readonly FreshnessSettings _settings;
    readonly ILogger<FreshnessHttpFunction> _logger;

    public FreshnessHttpFunction(IFreshnessRunner runner, FreshnessSettings settings, ILogger<FreshnessHttpFunction> logger)
    {
        _runner = runner;
        _settings = settings;
        _logger = logger;
    }

    [Function("FreshnessCheck")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Function, "post", Route = "freshness/check")] HttpRequestData request,
        CancellationToken cancellationToken)
    {
        var body = await request.ReadAsStringAsync().ConfigureAwait(false);
        var outcome = await FreshnessHttp.Execute(_settings, Cli.EnvironmentVariables(), body, _runner, cancellationToken).ConfigureAwait(false);
        if (outcome.StatusCode == 200)
            _logger.LogInformation("{Summary}", outcome.Body);
        else
            _logger.LogInformation("Freshness check was not run. HTTP {Status}.", outcome.StatusCode);

        var response = request.CreateResponse((HttpStatusCode)outcome.StatusCode);
        response.Headers.Add("Content-Type", "text/plain; charset=utf-8");
        await response.WriteStringAsync(outcome.Body).ConfigureAwait(false);
        return response;
    }
}
