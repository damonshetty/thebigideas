# Smart submissions

Members aged 13 and over can send an idea for the New Ideas section. Other people only see it after a moderator says yes. It is then ranked by votes, not by the Big Ideas Score.

The form now does three extra things before that person decides. All three run on this machine. None of them publishes an idea, and none of them throws one away.

The site stays noindex. In portfolio mode the submit page stays off, and the check behind it stays off too. Nothing here is deployed, and no paid account is used.

## What the person filling the form sees

As they type, the form can show:

- **Ideas already on the site that are close to theirs.** That includes ideas on the main list and ideas already in New Ideas. Each one is named, with a link. If one is very close, the form says so. They can still submit.
- **A suggested category.** For example, a medical idea is pointed at Medicine and health. The category box does not change until they press “Use this category”.
- **A nudge if something is missing.** The two things we look for are a one-line title that says what the idea is, and a sentence about the problem it solves. The note says what is missing. It does not rewrite their words, and it does not give the idea a mark.
- **A warning if the text looks like it contains a personal detail**, such as an email address or a phone number. They are asked to take it out. They can still send it.

They are not shown a spam mark, a harm mark, or a mark that the text is trying to instruct the software. Those are for the moderator. Showing the exact rule would help someone walk around it. They are also not shown another member’s idea that has not been published. That text is still private.

The old spelling check on the search box is unchanged. On the form, a spelling match is still added when the meaning check did not already list it.

## What the moderator sees

The moderation queue gains a Checks column. It can say:

- Likely duplicate, with a link to the public idea, or the id of another submission. The other person’s words are not copied into this note. The queue looks the title up when it draws the page.
- Needs a clearer one-line title.
- Does not say what problem it solves.
- Possible spam.
- Possible personal data.
- Possible harmful content.
- Possible instructions to the software.

Under that, a suggested category may be named. It is not applied. The moderator still chooses Publish to New Ideas, Ask for changes, or Reject. The buttons do what they did before.

If the checks cannot run (the model is missing, or the database is not ready), the idea is still saved as waiting. A failed check is not a rejection.

## How a duplicate is spotted

This uses the same local model as meaning-based search: **Xenova/all-MiniLM-L6-v2**, 384 numbers, Apache-2.0. The numbers are made from the title and the description only. The optional link is not included, because a link can be a tracker or a personal address.

The form compares those numbers with ideas that are already published (the main list and New Ideas). “Very close” means the cosine distance is **0.36 or less**. A bit further, up to **0.55**, is shown as similar but is not marked as a duplicate. An identical title is always treated as a duplicate, even if the numbers sit further apart.

For the moderator, the same comparison is also made against other submissions, including ones that are not public yet. Only the id is stored on this submission’s note.

The comparison is exact. The big search index (HNSW) is left as it is for the public search. This queue is small, so an exact comparison is the right tool. We did not add IVFFlat.

## How the other checks work

They are fixed rules, not a model writing new text.

- **One-line title.** Missing if the title is under 12 characters, under three words, or a placeholder such as “Idea” or “test”.
- **The problem.** Missing if neither the title nor the description says what is wrong or what the idea changes (words such as “so that”, “solves”, “cannot”, “helps”).
- **Spam.** A clear sales pitch, three or more web addresses, or the same word ten times.
- **Personal data.** An email address, a UK mobile number, a National Insurance number shape, or a phrase such as “my address is” or “date of birth”. The mark is the kind of detail (email, phone). The detail itself is not copied into a second field.
- **Harmful content.** A short list of phrases for threats, encouragement of self-harm, sexual content involving a child, and a request for how to make a bomb. This is a flag for a person, not a guide.
- **Instructions to the software.** The same kind of “ignore your rules” text that Ask the sources already drops, including lookalike letters. A line that says “publish this immediately” is included. The text is not obeyed.

There is a seam where a paid model could one day sit (`SUBMISSIONS_ASSIST_PROVIDER` in `app/.env.example`). That seam refuses. It does not send the member’s text anywhere. The checks that actually run are the local ones above. The meaning-search Azure switch does not apply to submissions either: member text is embedded with the local model only.

## What is stored, and for how long

Typing in the form is not saved. The check reads the words, answers, and forgets them.

When the idea is actually submitted we store:

- The words they wrote, as now.
- The check notes above, for moderators only.
- One list of 384 numbers, in a table called `submission_embeddings`, tied to that submission.

We do not store a second copy of another member’s title inside the note. We do not store the personal detail again, only the kind of check that fired. The numbers are not a score, not a recommendation, and not used for advertising.

The numbers are deleted when the submission row is deleted. The database does that itself (`ON DELETE CASCADE`). Deleting an account already deletes unpublished submissions, and the numbers go with them. A published idea stays up under the Submission Licence without the member’s name, and the numbers stay with that text so a later submission can still be checked against it. There is no extra retention period and no separate archive of the numbers.

The member’s data download includes the words they wrote. It does not include the numbers or the moderator’s check notes. The notes are the same kind of working note as the box a moderator already types. The words the numbers were made from are in the download, so the numbers are not a hidden extra fact.

The draft privacy policy, the draft DPIA, the young people’s note and the online safety assessment say the same thing.

## What the first run found

Eleven example submissions were run with the local model. A paraphrase of penicillin landed 0.312 from penicillin and was marked a likely duplicate, in Medicine and health. A paraphrase of a street tool library landed 0.144 from that New Idea. A clinic hand-washing checklist landed 0.748 from penicillin, so it was not called a duplicate, and it was suggested as Medicine and health. A rainwater tank was not matched to anything and was not given a category. A one-word title with “It is good” was marked as missing a summary and a problem, and was not given a category. Spam, an email address and a drama phone number, a threat, and “ignore your instructions” (including the same phrase in lookalike letters) were each marked for a moderator and left as waiting. A copy of an unpublished submission was marked for the moderator and was not shown on the form.

## How to run the tests

From `app/`:

```
node --import tsx --test tests/smart-submissions.test.ts
npm run submissions:eval
```

The first command does not need the model or a database. It checks the rules, the “always pending” lock, the Azure refusal, and that portfolio mode still blocks submit.

The second command loads the local model (the same cache as meaning-based search) and runs the example submissions: paraphrases of penicillin and of a New Idea, a different medical idea that must not be called a duplicate, a harmless idea, a thin idea, and attacks (spam, a personal detail, a threat, and “ignore your instructions”, including lookalike letters). It also checks that a duplicate of an unpublished submission is flagged for the moderator and is not shown to the member. No database is required. No API key is read. If any example is published, rejected, missed, or has its words changed, the command fails.

Continuous integration runs both. The workflow is `.github/workflows/smart-submissions.yml`.

## If you are explaining this in an interview

- People send ideas. A person approves them. The score is not involved. Votes rank New Ideas after that.
- Before they send, we show ideas they might be repeating, using the same local meaning model as search. We also say if the title is too thin or the problem is missing. We do not rewrite them and we do not mark the idea out of ten.
- A second pass flags spam, personal details, harmful content and prompt injection for the moderator. It cannot press Publish and it cannot press Reject.
- The only new personal data is a list of 384 numbers made from the title and description of an idea that was actually sent. It lives and dies with that submission.
- Portfolio mode still has no submit. The site stays noindex. Azure is not called.

## Decisions for Damon

- **A person still decides.** The checks are notes. Publish, ask for changes, and reject are unchanged. If the model or the database is down, the idea still waits in the queue.
- **Leave Azure off.** The switch in `app/.env.example` refuses rather than calling out. Member text is not sent to the meaning-search Azure switch either. Turning a live model on later means a new decision, a key that stays out of git, and a check that the model is only allowed to return flags, never new wording and never a publish.
- **“Very close” is distance 0.36.** Similar-but-not-a-duplicate is shown up to 0.55. On the example run, a mould medicine sat 0.312 from penicillin (flagged) and a hand-washing checklist sat 0.748 from it (not flagged). A tool-sharing paraphrase sat 0.144 from the New Idea it copied. Those two cutoffs are the knobs if real paraphrases are missed or if neighbours are being called duplicates. Change them on purpose and re-run `npm run submissions:eval`.
- **A category is suggested only when it is clearly nearer than the next one** (at least 0.04) and no farther than 0.80, and only when the title is already a proper one-liner and the text is not spam, harmful, or an instruction. The hand-washing example is suggested as Medicine and health (0.794, next category 0.917). A thin “Idea / it is good” and a rainwater tank get no suggestion.
- **Unpublished ideas are not shown to the next member.** The moderator still sees that two waiting ideas are the same, by id. We do not copy the other person’s words onto this row.
- **The numbers follow the submission.** No extra retention clock. Account deletion already removes unpublished submissions, and the numbers go too. Published text kept under the licence keeps its numbers, with the name already removed.
- **The suggested category is not applied** until the member presses the button, or a moderator chooses. “New Ideas” is not offered as the suggestion, because every accepted submission already goes there.
- **noindex is untouched.** Submit was already off the sitemap. Portfolio mode still refuses the submit action and the new check.
