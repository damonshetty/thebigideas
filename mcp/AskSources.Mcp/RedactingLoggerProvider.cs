using Microsoft.Extensions.Logging;

namespace AskSources.Mcp;

/// <summary>
/// JSON lines on stderr. The configured token is scrubbed from rendered messages.
/// State keys that look like credentials are dropped.
/// </summary>
public sealed class RedactingLoggerProvider : ILoggerProvider
{
    readonly string? _secret;

    public RedactingLoggerProvider(string? secret) => _secret = secret;

    public ILogger CreateLogger(string categoryName) => new Logger(categoryName, _secret);

    public void Dispose() { }

    sealed class Logger : ILogger
    {
        readonly string _category;
        readonly string? _secret;

        public Logger(string category, string? secret)
        {
            _category = category;
            _secret = secret;
        }

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => logLevel >= LogLevel.Information;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            if (!IsEnabled(logLevel) || formatter is null)
                return;
            var rendered = formatter(state, exception);
            var fields = new Dictionary<string, object?>
            {
                ["category"] = _category,
                ["message"] = rendered,
            };
            if (exception is not null)
                fields["exception"] = exception.GetType().Name;
            if (state is IEnumerable<KeyValuePair<string, object?>> values)
            {
                foreach (var pair in values)
                {
                    if (pair.Key is "{OriginalFormat}" || EventLogFormat.IsSensitiveKey(pair.Key))
                        continue;
                    fields.TryAdd(pair.Key, pair.Value);
                }
            }
            Console.Error.WriteLine(EventLogFormat.Line(logLevel.ToString(), eventId.Name ?? "log", fields, _secret));
        }
    }
}
