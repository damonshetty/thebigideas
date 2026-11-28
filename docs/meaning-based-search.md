# Meaning-based search

Search on The Big Ideas still understands a rough spelling and another name for an idea. It can now also understand a different way of saying the same thing. "Jabs" brings up smallpox vaccination. "Internet protocols" brings up TCP/IP. The words a visitor is shown are never written by the model. On Ask the sources, a quotation on screen is still a quotation that was already stored in the research files.

The site stays noindex. Portfolio mode is unchanged. Nothing here is deployed, and no paid account is used.

## What an embedding is

An embedding is a list of numbers that stands in for a piece of text. Two pieces of text that mean similar things get similar lists, even when they do not share words. "Jabs" and "smallpox vaccination" do not look alike as words, but their lists sit nearer each other than "jabs" does to an unrelated idea. The computer compares the lists and brings back the nearest ideas. It is not reading the page and it is not inventing a fact. It is only choosing which stored idea to offer.

The list for this site has **384 numbers**. The model that makes the lists is **Xenova/all-MiniLM-L6-v2**, a small free model (the quantized ONNX copy of sentence-transformers/all-MiniLM-L6-v2). Its licence is **Apache-2.0**. It runs on the machine. The first run downloads the model once into a cache folder that is not committed. After that it works offline.

Each idea is turned into a list from its title, its summary and its categories. Each stored source passage is turned into its own list from the quotation and what that quotation is filed as supporting. Other names for an idea (aeroplane, TCP/IP) stay on the ordinary keyword side, so a known nickname still matches even before the meaning step.

## How the two kinds of search are combined

There are three ways a search can match:

1. **Spelling and nicknames**, which the site already had. A near miss such as "telegrafe" still finds "Télégraphe", and a saved other name still counts.
2. **Keyword search**, which is Postgres full-text. It finds the words you typed, including words in the summary and the saved nicknames. It does not understand "jabs".
3. **Meaning search**, which is the nearest embedding.

The page adds those lists together with reciprocal rank fusion. In plain terms: an idea gets points for how high it sits on each list, and the points are added up. An idea that only the meaning list knows about can still win. An idea that the spelling list already found is not thrown away.

If the lists of numbers have not been built yet, or the model cannot be loaded, the page falls back to the spelling search. A nonsense string such as "zzqqxx" still returns nothing.

Ask the sources can call `retrievePassages` in `app/src/lib/askSources/retrieve.mjs` when it wants this ranking. That function hands back the stored passage. The quote field is the quotation from the file. The normal Ask the sources answers are unchanged, and the safety test for those answers still has to pass.

## The scores

Twenty-two real questions were run over the ideas already in `research/ideas/`. For each question we recorded whether the right idea was in the top 5 (recall@5) and how high the first right idea sat (MRR: 1 means it was first, 0.5 means it was second).

| Search | recall@5 | MRR |
| --- | ---: | ---: |
| Keyword only | 0.273 | 0.273 |
| Meaning only | 1.000 | 0.977 |
| Both together (hybrid) | 1.000 | 0.977 |

On that first run, keyword search found 6 of the 22, including "aeroplane", "internet protocols" and "splitting the atom", and missed "jabs". Meaning search found every question inside the top 5. "Survival of the fittest" came second (just behind germ theory) and everything else came first. Putting the two together did not make the meaning results worse. "Jabs" is now also a saved other name, because its meaning distance ties with nonsense (see [Where search draws the line](search-cutoff.md)), so a fresh keyword run finds it as well. The floor above is the original hybrid score and has not been raised.

These hybrid figures are the line in the sand. The build fails if a later change drops either number. The record of this first run is `app/src/lib/embeddings/eval/first-run.json`. The line itself is `app/src/lib/embeddings/eval/baseline.json`.

## How to run it again

The database has to be the local one on port **5544**, and Postgres has to include pgvector. The demo Docker image is `pgvector/pgvector:pg17`. The app still talks to that demo database inside Docker. On the machine you develop on, the cluster stays at `127.0.0.1:5544`.

From `app/`:

```
npm run embeddings:reindex
```

That builds or refreshes the lists of numbers. It only redoes an idea or a passage whose text has changed. A second run straight away should report that everything was unchanged. It refuses to run against any database that is not on this machine at port 5544.

The website only offers ideas that are already published in the database. Until an idea has a published row, meaning search will not show it on the site, even if the research file exists. After you import or edit ideas, run the reindex again.

To repeat the 22-question test, point `DATABASE_URL` at a local Postgres that has pgvector and run:

```
npm run embeddings:eval
```

No API key is read. The test fails the process if the hybrid scores fall below the committed baseline.

## If you are explaining this in an interview

- Ordinary search finds the words someone typed. Meaning search finds the idea when they use different words. "Jabs" and "smallpox vaccination" are the example.
- We keep both, and we add them together, so a typo or a nickname still works and a paraphrase works too. The adding-up rule is called reciprocal rank fusion: each list gives the idea points for its place, and the points are summed.
- The model is small, free and local. Its name is Xenova/all-MiniLM-L6-v2, the licence is Apache-2.0, and each text becomes 384 numbers. We did not spend money and we did not put a key in git.
- The numbers live in Postgres, using the pgvector extension and an HNSW index. That index suits a few hundred rows. The other common index, IVFFlat, wants thousands of rows before it is useful, so we did not use it.
- Ask the sources still only shows a quotation that was already stored. Meaning search can choose which stored quotation to look at. It cannot write one.
- A fixed set of 22 questions is part of the build. If the combined search gets worse than this first run, the build fails.

## Decisions for Damon

- **Leave the Azure switch off.** It is in `app/.env.example` as placeholders only. Turning it on later needs an Azure deployment that returns exactly 384 numbers, a key that stays out of git, and a fresh reindex. Do not mix Azure numbers with the local model's numbers in the same table.
- **Portfolio mode stays on the local model** unless `EMBEDDINGS_ALLOW_LIVE` is also set to exactly `true`. Same idea as Ask the sources.
- **Run `npm run embeddings:reindex` after ideas change**, on the local database. Until the first reindex, the site keeps the spelling search it already had.
- **The nonsense cutoff is 0.55 cosine distance.** The old line of 0.80 let "zzqqxx" match mobile phones on the demo list. The measurement, the new line, and the plain-English note are in [docs/search-cutoff.md](search-cutoff.md). "Jabs" is a saved name, so it still finds smallpox vaccination. The 22-question test does not use the cutoff. It ranks the whole list.
- **Changing the model means a new baseline.** The test refuses to pass if the model name in the baseline file does not match the model in the code.
- **noindex is untouched.** This does not turn indexing on.
