using TheBigIdeas.AppHost;

var builder = DistributedApplication.CreateBuilder(args);
builder.AddTheBigIdeas(TheBigIdeasOptions.From(builder.Configuration));
builder.Build().Run();
