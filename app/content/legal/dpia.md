> **DRAFT, not legal advice, not approved.** This Data Protection Impact Assessment is a working draft prepared from the current local build. Operator, contact details, ICO registration number, the named person responsible and the sign-off are placeholders until the operator supplies them. It must be completed, reviewed and signed before launch.

# Data Protection Impact Assessment (DPIA): DRAFT

**Version:** draft 0.1, 1 November 2026. **Controller:** [OPERATOR NAME AND ADDRESS, TODO]. **ICO registration:** [TODO]. **Named person responsible:** [NAMED PERSON, TODO]. **Sign-off:** [NOT SIGNED].

Related: [Privacy policy](/legal/privacy-policy) · [Children's Code assessment](/legal/childrens-code-assessment) · [Online safety risk assessment](/legal/online-safety-risk-assessment) · [Privacy for young people](/legal/young-people)

## 1. Why a DPIA is needed

The Site lets people aged 13 and over create an account, vote, comment, add opinion points to the For / Against panel and submit ideas. Processing personal data of children in an online service is a factor the ICO says calls for a DPIA, and standard 2 of the Children's Code requires one.

## 2. Description of the processing

| Data | Purpose | Lawful basis (to confirm) | Kept for |
|---|---|---|---|
| Email, password hash, display name | Account and sign-in | Contract | Until the account is deleted |
| Age band (13–17 / 18+), age confirmation, terms version | Apply under-18 protections; record agreement | Legal obligation / legitimate interests | Until the account is deleted |
| Privacy settings (all off by default) | Respect choices | Contract | Until the account is deleted |
| Votes | People's rank | Contract | Deleted with the account |
| Comments and opinion points | Public discussion, pre-moderated for under-18s | Contract | Opinion points and votes deleted with the account; comment handling as set out in the privacy policy [TO CONFIRM] |
| Idea submissions | New Ideas section | Contract and Submission Licence | As the Submission Licence says |
| List of 384 numbers made from a submitted title and description only | Spot likely duplicates for the member and for moderators | Legitimate interests | Deleted with the submission. Not made for text that was not submitted. Not a score, and not used to recommend pages or to advertise. A published submission kept under the licence keeps the list with the text. |
| Source or correction suggestions on facts (fact, account, optional URL, note, under-18 flag, dates) | Improve fact accuracy; staff-only queue, never published or emailed, never changes a fact until staff confirm an official or primary source | Legitimate interests | Deleted with the account; otherwise 12 months after dealt with (kept as a lead or rejected), then deleted. Pending suggestions are not purged. (Damon decided 6 Nov 2026.) |
| Reports and moderation log | Safety and legal duties | Legal obligation / legitimate interests | [RETENTION PERIOD, TODO] |
| Rate-limit records (request key and time) | Abuse prevention | Legitimate interests | Pruned after 24 hours |
| Page view counts (day, path, count only) | Aggregate statistics | Legitimate interests | Contains no personal data |
| Optional Google Analytics 4, only after Accept (page path, device and browser data Google describes, a random id in the `_ga` cookie, coarse location Google says it derives from the IP) | Count which pages are read | Consent | Google's retention setting, which the owner still has to save. Recommendation: 2 months. Cookies deleted when consent is withdrawn. The choice is remembered about 6 months in local storage on the device. |

**Not collected:** date of birth, location, photos, private messages, contact lists, and advertising identifiers. We do not use advertising cookies. Optional Google Analytics cookies are set only after the visitor accepts, as in the row above. Members aged 13–17 are shown publicly as "Member", not by display name.

## 3. Consultation

[TODO: describe consultation. Where possible include young people or parents, and a moderator's view. Record dates and what changed as a result.]

## 4. Necessity and proportionality

- Only data needed to run accounts and moderation is collected (see section 2).
- High-privacy defaults for everyone; no profiling for content or adverts.
- Under-18 comments and all opinion points are moderated before they appear.
- Members can export and delete their account themselves (Account page).
- Processors: [HOSTING PROVIDER, EMAIL PROVIDER, TODO] with data processing agreements [TODO]. Google Analytics is an additional processor only after a visitor accepts. The owner still has to confirm Google's processing terms. Not signed off.

## 5. Risks and measures

| Risk to people | Likelihood / severity (draft) | Measures in the build | Residual risk |
|---|---|---|---|
| A young member shares personal details in a public comment or point | Possible / significant | Pre-moderation for under-18s; guidelines; report button; "Member" label instead of display name | Low–medium |
| Contact from adults to children | Remote / significant | No messaging, profiles, followers or location features | Low |
| Harmful or bullying content | Possible / significant | Moderation queue, reports, hiding, audit log | Low–medium |
| A member (possibly under 18) puts personal data or abuse in a correction note, or a suggestion is used to plant false information | Possible / moderate | Staff-only queue (never public, no emails); under-18 suggestions flagged and pre-moderated; signed-in verified accounts only; per-account rate limit; Turnstile when enabled; same-origin (CSRF) check; a suggestion never edits a fact, staff must confirm an official or primary source by hand; deleted with the account, or 12 months after dealt with | Low |
| A submission contains personal details, spam, harmful content, or text aimed at the software, or it repeats an idea already on the site | Possible / moderate | Local checks mark it for a moderator. They never publish it and never reject it. The duplicate list is made from the title and description only, is not stored for text that was not sent, and is deleted with the submission. The form warns the member about a personal detail and a missing line without rewriting their words | Low |
| Account takeover | Possible / moderate | Hashed passwords, login rate limits, email confirmation, reset tokens | Low |
| Over-retention | Possible / minimal | Rate-limit pruning; account deletion; automatic purge of dealt-with fact suggestions after 12 months; aggregate-only page counts | Low (other retention periods still TODO) |
| A reader's IP address and browser details go to a third party (Our World in Data) when they load an embedded chart | Likely when used / minimal | Click-to-load: nothing is fetched from ourworldindata.org until the reader clicks. The iframe uses `referrerpolicy="no-referrer"` and a sandbox. Only `https://ourworldindata.org/grapher/...` links are allowed (staff-only field). Explained in the privacy policy, with a plain link as an alternative | Low |
| A visitor's page views and a random client id go to Google if they accept analytics | Only after Accept | The Google tag is not loaded before Accept. Reject leaves it off. Withdrawing consent sets analytics storage to denied and deletes `_ga` cookies. Ads signals stay off in the tag. The page path is sent without the query string. Retention, Google signals and the processing contract still have to be set by the owner in Google Analytics. | Low once those admin steps are done. Not signed off. |
| Misleading information presented as fact | Possible / moderate | Only staff-confirmed facts are shown, each with a source link, checked-on date and named reviewer. Sources are official or primary, or reliable secondary sources shown with a visible “Secondary source” label (Damon's decision, 1 Nov 2026); leads are never shown; opinions labelled | Low |

## 6. Sign-off and outcomes

| Item | Name / date | Notes |
|---|---|---|
| Measures approved by | [NAMED PERSON, TODO] | |
| Residual risks approved by | [NAMED PERSON, TODO] | If any high risk remains, consult the ICO before launch. |
| DPO / privacy advice | [TODO] | |
| Review date | [TODO, at least yearly and before new features that add contact between members] | |
