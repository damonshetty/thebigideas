using FreshnessMonitor;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using SourceChecker;

var environment = Cli.EnvironmentVariables();
var settings = FreshnessSettings.FromEnvironment(environment);

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices(services =>
    {
        services.AddSingleton(settings);
        services.AddSingleton<IFreshnessRunner>(new FreshnessRunner(new FreshnessDependencies
        {
            Environment = environment,
        }));
        services.AddFreshnessTelemetry(environment);
    })
    .Build();

host.Run();
