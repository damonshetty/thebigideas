using AskSources.Mcp;

if (args.Contains("--self-test"))
    return SelfTest.Run();

if (args.Contains("--http"))
    return await HttpTransportHost.RunAsync();

await StdioTransportHost.RunAsync(args);
return 0;
