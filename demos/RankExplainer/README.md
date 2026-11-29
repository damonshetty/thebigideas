# Why this rank (demo only)

This is a note for Damon.

The website already explains a score in its own words. That wording is a fixed template filled in from the stored numbers. It cannot add a claim. This folder is a separate experiment. It is not connected to any page, and it must not be merged into the site.

## Why it stays a demo

Every score we hold is still an unconfirmed draft range. Some band calls were made by the assistant and are waiting for you to review them. The stored note says “Damon to review”.

A chat model does not store that care. It rewrites. A rewrite can turn “draft range, pending review” into a sentence that sounds decided: “this score is confirmed”, “the final rank”, a version we do not use, or a number that was never stored. A fluent paragraph is not a safer paragraph. That is why this explainer is not allowed onto the idea page. The page keeps the fixed template.

## What it will say

You give it three things, as JSON or as one of the fixtures:

- the band stored for each criterion (or no band)
- the weights for that method version (today, trial v0.1: 25, 25, 15, 15, 10, 10)
- which band calls are pending review

It then writes a plain-English explanation of the draft range. The fixtures are the DNA double helix and the transistor, copied from the idea records. The DNA record has two pending calls, longevity and enabling power. The transistor record has none.

## What stops a rewrite from sounding settled

The demo uses a mock chat service. The mock is deterministic. It needs no key and it makes no network call. That is the default.

After the mock writes, a checker splits the text into sentences. It rejects a sentence that is not traceable to the input:

- a number that is not a stored weight, band end, method version, or the draft range those produce
- a band that is not one of the stored bands
- a method version other than the one on the input
- the word “confirmed” or the word “final” (the word “unconfirmed” is allowed, because that is the stored status)
- “pending review” attached to a criterion whose flag is false, or used when nothing is pending

If any sentence is rejected, the whole explanation is thrown away. A fixed template is used instead. The template is checked with the same rules. Pending-review calls are named in the mock wording and in the template, in the same sentence as the criterion.

## Azure OpenAI is wired and switched off

The code can build an Azure OpenAI chat service, the same kind of option the Ask the sources tool keeps for later. It does not turn itself on.

Leave `RANK_EXPLAINER_PROVIDER` unset, or set it to `mock`. If it is set to `azure` and the endpoint, the key or the deployment name is missing, the program refuses and does not call out. Do not put a key in this repo or on the command line. The tests use a fake key only to prove the refusal does not print it, and they do not send a request.

## Run it

From the repo root, with the .NET 8 SDK:

```
dotnet test demos/RankExplainer.Tests/RankExplainer.Tests.csproj -c Release
dotnet run --project demos/RankExplainer -- --fixture dna-double-helix
dotnet run --project demos/RankExplainer -- --record research/ideas/transistor.json
```

CI runs the same build and the same tests. It has no secrets.

Please leave the pull request as a draft. Do not merge it, and do not point a page at this project.
