# Local and CI image for the Ask the sources MCP server.
# It is not a public host. HTTP stays on the address the process is given,
# which defaults to 127.0.0.1 unless ASK_SOURCES_MCP_BIND is set.
FROM mcr.microsoft.com/dotnet/sdk:8.0-alpine AS build
WORKDIR /src
COPY mcp/AskSources.Mcp/AskSources.Mcp.csproj mcp/AskSources.Mcp/
COPY libs/PromptGuard/TheBigIdeas.PromptGuard.csproj libs/PromptGuard/
RUN dotnet restore mcp/AskSources.Mcp/AskSources.Mcp.csproj
COPY mcp/AskSources.Mcp/*.cs mcp/AskSources.Mcp/
COPY libs/PromptGuard/*.cs libs/PromptGuard/
RUN dotnet publish mcp/AskSources.Mcp/AskSources.Mcp.csproj -c Release -o /publish --no-self-contained /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0-alpine AS runtime
RUN apk add --no-cache nodejs \
    && node --version
WORKDIR /app
COPY --from=build /publish /app/server
COPY app/src/lib/askSources/cli.mjs \
     app/src/lib/askSources/engine.mjs \
     app/src/lib/askSources/guard.mjs \
     app/src/lib/askSources/passages.mjs \
     app/src/lib/askSources/azure.mjs \
     app/src/lib/askSources/faithfulness.mjs \
     app/src/lib/askSources/otel.mjs \
     /app/app/src/lib/askSources/
COPY research/ideas /app/research/ideas
ENV ASK_SOURCES_ROOT=/app \
    ASK_SOURCES_PROVIDER=mock \
    PORTFOLIO_MODE=true \
    ASK_SOURCES_ALLOW_LIVE=false \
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
