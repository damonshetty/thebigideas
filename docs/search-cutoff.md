# Where search draws the line

Search on The Big Ideas mixes three lists and then stops when a match is too weak to trust.

1. **Spelling and saved names.** A rough spelling still finds the idea, and a saved other name still counts. "Jabs" is a saved name for smallpox vaccination. "Aeroplane" and "TCP/IP" are saved names too.
2. **Keyword search.** Postgres full-text finds the words you typed in the title, the summary and the saved names.
3. **Meaning search.** A small local model turns the question and each idea into a list of 384 numbers (Xenova/all-MiniLM-L6-v2). Closer lists mean a closer meaning. The distance is cosine distance: 0 is the same meaning, and larger numbers are further away.

The page adds the three lists with reciprocal rank fusion. An idea scores points for how high it sits on each list, and the points are added up. An idea has to be published. A draft never appears.

Meaning search only joins that vote when the distance is **0.55 or closer**. That number is the no-match cutoff.

## What we measured

The labelled set has 32 real questions and 27 questions that must show nothing. The real questions cover other names, misspellings (penicilin, pasterization, telegrafe), acronyms (TCP/IP, DNA, WWW, IVF, MRI, CAT, LED) and paraphrases ("sunlight turned into electricity", "charter of english liberties"). The questions that must show nothing are:

- nonsense: zzqqxx, asdfqwer, qqqqqq, xyzzy, blorp, zzzzzz
- off-topic: banana bread recipe, premier league scores, how to tie a necktie, reset my netflix password, key lime pie
- near-misses: nuclear family, web of lies, cellular respiration, container garden, assembly of a choir, natural yogurt, flight of stairs, steam iron for clothes, wallpaper paste, jabberwocky, board game night, credit card rewards, positive thinking, webbed feet, ionic bond, planets in the solar system

The catalogue is the 32 research ideas plus the candidate ideas that are not in those files, including mobile cellular telephony. That is the demo list on which "zzqqxx" was matching mobile phones. Distances below are cosine distance, rounded to three decimal places.

### Real questions: distance to the right idea

| Band | Questions |
| --- | ---: |
| Closer than 0.40 | 8 |
| 0.40 to 0.55 | 14 |
| 0.55 to 0.80 | 10 |
| Further than 0.80 | 0 |

The closest right idea is MRI, at 0.249. The furthest in this set is "jabs", at 0.787.

The ten questions past 0.55 are still answered, by a saved name, a spelling, or the words in the summary. Meaning search is not what brings them in. They are "jabs" (saved name, 0.787), "telegrafe" (0.772), "prisoners of war" (0.727), "WWW" (0.713), "pasterization" (0.701), "penicilin" (0.644), "splitting the atom" (0.611), "germs cause disease" (0.604), "airplane" (0.585) and "aeroplane" (0.583).

### Questions that must show nothing: distance to the nearest idea

| Band | Questions |
| --- | ---: |
| Closer than 0.40 | 0 |
| 0.40 to 0.55 | 0 |
| 0.55 to 0.80 | 17 |
| Further than 0.80 | 10 |

The nearest false idea in the whole set is "nuclear family", 0.568 from nuclear fission. "zzqqxx" is 0.787 from mobile cellular telephony. "banana bread recipe" is 0.787 from short wheat. Nothing in this set is closer than 0.55.

## Why the line is 0.55

The old line was 0.80. It was chosen when the only ideas in the test were the 32 research write-ups, where "zzqqxx" sat about 0.82 from its nearest idea and 0.80 looked safe. On the demo list the same string sits at 0.787 from mobile cellular telephony, which is inside 0.80, so the site showed that idea.

0.55 is in the empty gap between the two groups. The furthest real question that meaning search is still trusted to answer on distance alone is about 0.54 (DNA, public and private keys). The closest question that must show nothing is 0.57 (nuclear family). 0.55 keeps the first group and drops the second.

0.80 cannot do that. "Jabs" and "zzqqxx" land on the same distance, 0.787. A line wide enough for "jabs" is wide enough for the gibberish. "Jabs" is therefore a saved name, and the meaning line stays at 0.55.

A few real paraphrases also sit past 0.55, in the same band as the near-misses, and the site leaves them out. Showing them would mean showing the near-misses as well.

| Question | Distance to the right idea |
| --- | ---: |
| mould that cures infection | 0.630 |
| crates that move from ship to train | 0.637 |
| phone battery you can recharge | 0.650 |
| gravity bends space and time | 0.662 |
| factory where the work comes to the worker | 0.682 |
| linked pages on a computer network | 0.709 |
| shape of the genetic code | 0.710 |
| survival of the fittest | 0.871 |

"Survival of the fittest" is closer to germ theory (0.851) than to evolution (0.871). The old line of 0.80 already hid it.

Two other guards sit beside the distance line.

- A question of several words is a spelling match only when every content word belongs to the idea. "Nuclear family" shares one word with nuclear fission and is dropped. "Telegrafe machin" is still close on both words and is kept.
- A single word has to score at least 0.55 on the spelling scale. "Blorp" scores 0.50 against "blood" and is dropped. "Penicilin" scores about 0.75 and is kept.

## Scores before and after

Same 32 questions and same 27 rejections. Before is the old line of 0.80 with no saved name for "jabs" and no check that every word belongs. After is the line at 0.55.

| | Precision@5 | Recall@10 | MRR | Hard negatives that returned something |
| --- | ---: | ---: | ---: | ---: |
| Before | 0.326 | 1.000 | 0.969 | 24 of 27 |
| After | 0.907 | 1.000 | 1.000 | 0 of 27 |

Precision@5 is the share of the ideas actually shown, looking at most at the first five, that were labelled right. One right idea and nothing else scores 1. Recall@10 is the share of the labelled ideas that appeared in the first ten. MRR is 1 when the first result is right.

The build fails if precision@5 falls below **0.907292**, recall@10 or MRR falls below **1**, or any hard negative returns an idea. Those floors are in `app/src/lib/embeddings/eval/cutoff-baseline.json`. The 22-question ranking test is unchanged and still clears recall@5 of 1 and MRR of 0.977. That test ranks the whole list and does not use this cutoff.

## For Damon

Someone typing nonsense used to get a real idea. "zzqqxx" brought up mobile phones, because the meaning score for gibberish was as close as the score for a genuine slang word.

The new rule is stricter. Meaning search only speaks up when it is clearly close. Gibberish, questions about something else (a recipe, a football score, a password), and trick phrases that share one word with a real idea ("nuclear family", "web of lies") come back empty.

"Jabs" still finds smallpox vaccination, because we saved it as another name for that idea. The meaning score alone could not tell "jabs" from "zzqqxx": both were 0.79 away from their nearest idea. Acronyms such as TCP/IP, and misspellings such as "penicilin", still find the right idea.

A handful of looser paraphrases, including "survival of the fittest" and "mould that cures infection", sit in the same uncertain band as the trick questions. The site does not guess on those. The line can be moved later, on purpose, by measuring this same list again.

Nothing here calls a paid service. The model runs on the machine. `npm run embeddings:reindex` still refuses any database that is not on this machine at port 5544. Only published ideas are shown.
