# Local and CI image for the Ask the sources MCP server.
# It is not a public host. HTTP stays on the address the process is given,
# which defaults to 127.0.0.1 unless ASK_SOURCES_MCP_BIND is set.
FROM mcr.microsoft.com/dotnet/sdk:8.0-alpine AS build
WORKDIR /src
COPY mcp/AskSources.Mcp/AskSources.Mcp.csproj mcp/AskSources.Mcp/
RUN dotnet restore mcp/AskSources.Mcp/AskSources.Mcp.csproj
COPY mcp/AskSources.Mcp/*.cs mcp/AskSources.Mcp/
RUN dotnet publish mcp/AskSources.Mcp/AskSources.Mcp.csproj -c Release -o /publish --no-self-contained /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0-alpine AS runtime
RUN apk add --no-cache nodejs \
    && node --version
WORKDIR /app
COPY --from=build /publish /app/server
# The whole library, not a fixed file list. A new import then comes along
# instead of crashing the self-test with a missing module.
COPY app/src/lib/askSources /app/app/src/lib/askSources
COPY mcp/AskSources.Mcp/check-imports.mjs /tmp/check-imports.mjs
RUN node /tmp/check-imports.mjs /app/app/src/lib/askSources && rm /tmp/check-imports.mjs
COPY research/ideas /app/research/ideas
# Tracing stays in memory for this image. No trace file, and no Azure export.
ENV ASK_SOURCES_ROOT=/app \
    ASK_SOURCES_PROVIDER=mock \
    PORTFOLIO_MODE=true \
    ASK_SOURCES_ALLOW_LIVE=false \
    ASK_SOURCES_TRACE_LOCAL=false \
    ASK_SOURCES_OTEL_EXPORTER=local \
    DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1 \
    ASPNETCORE_URLS= \
    ASPNETCORE_HTTP_PORTS= \
    DOTNET_URLS= \
    ASK_SOURCES_MCP_PORT=8741
# The aspnet image already has a non-root user named app.
USER app
EXPOSE 8741
ENTRYPOINT ["dotnet", "/app/server/AskSources.Mcp.dll"]
CMD ["--http"]
