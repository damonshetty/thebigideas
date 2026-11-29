> **DRAFT, not legal advice, not approved.** Operator name, address, ICO registration number, the named person responsible and the complaints contact are placeholders until the operator supplies them. This assessment must be reviewed and signed off before launch.

# ICO Children's Code (Age Appropriate Design Code): standards assessment

**Version:** draft 0.2, 1 November 2026. **Owner:** [NAMED PERSON, TODO]. **Operator:** [OPERATOR NAME AND ADDRESS, TODO]. **ICO registration:** [TODO].

## Why the Code applies

The Site is an online service likely to be used by children: members can join from age 13, and readers of any age can browse without an account. The ICO's Age Appropriate Design Code (the Children's Code) therefore applies. This page takes each of the 15 standards in turn and records: what the standard asks, what the Site does now, the evidence in the current build, the remaining risk, and the actions still to do.

What the Site is: a public list of ideas ranked by a published method, with a separate, opinion-labelled People's rank. Members can vote, comment and submit ideas. There are **no** private messages, profile pages, photos or videos from members, location features, follower lists, notifications, streaks or adverts.

Related pages: [Privacy for young people](/legal/young-people) · [Privacy policy](/legal/privacy-policy) · [Online safety risk assessment](/legal/online-safety-risk-assessment) · [Reports, complaints and appeals](/legal/complaints) · [Community guidelines](/legal/community-guidelines).

## Summary

| # | Standard | Status |
|---|---|---|
| 1 | Best interests of the child | Met in design; record in DPIA |
| 2 | Data protection impact assessment | **Partly met: [draft DPIA](/legal/dpia) written, not signed** |
| 3 | Age-appropriate application | Met for current risk level |
| 4 | Transparency | Met; wording to test |
| 5 | Detrimental use of data | Met |
| 6 | Policies and community standards | Met |
| 7 | Default settings | Met |
| 8 | Data minimisation | Met |
| 9 | Data sharing | Partly: processors not yet named |
| 10 | Geolocation | Met (not collected) |
| 11 | Parental controls | Met (none offered) |
| 12 | Profiling | Met (off) |
| 13 | Nudge techniques | Met |
| 14 | Connected toys and devices | Not applicable |
| 15 | Online tools | Met; contact details placeholder |

## 1. Best interests of the child

**The standard:** the best interests of the child should be a primary consideration when designing and developing the service.

**What we do:** features were chosen to avoid contact risk between adults and children. Members cannot message each other, follow each other or see each other's profiles. Comments are short text only, with no images or links shown as previews. Under-18 members' comments are held for a moderator before they appear. The ranking is about ideas, not people, and does not reward personal popularity.

**Evidence in the build:** no messaging, profile or follow features exist in the code; comment moderation mode is set to "pre" for members whose age group is 13–17 or unknown.

**Remaining risk:** public comments could still contain harmful content or personal details. **Actions:** record this balancing exercise in the DPIA (standard 2); review whenever a new feature adds contact between members.

## 2. Data protection impact assessment (DPIA)

**The standard:** carry out a DPIA to assess and reduce risks to children's rights and freedoms.

**What we do now:** this page and the online safety risk assessment record the main risks and mitigations. A [draft DPIA](/legal/dpia) now exists; it still needs consultation, retention periods and sign-off.

**Actions before launch:** the operator writes and signs a DPIA covering: purposes and lawful bases; the data map (account, votes, comments, submissions, reports, rate-limit records, page counts); risks to 13–17 year olds; consultation (where possible with young people); and sign-off by the named person. Owner: [NAMED PERSON, TODO].

## 3. Age-appropriate application

**The standard:** take a risk-based approach to recognising the age of users and apply the Code's standards to child users.

**What we do:** sign-up asks for an age group (13–17 or 18+) and refuses under-13s. We do not ask for a date of birth. Anyone whose age group is unknown is treated as under 18. Because the Site has low contact risk, self-declaration is used; the same high-privacy settings apply to everyone, so a wrong answer does not unlock riskier features.

**Evidence:** the age group, age confirmation and terms version fields cannot be changed by members themselves (only by staff); an automated test checks that a member's attempt to change them is rejected.

**Actions:** consider stronger age assurance if features with higher risk are ever added.

## 4. Transparency

**The standard:** privacy information must be concise, prominent and in clear language suited to the child's age, with "bite-sized" explanations at the point of use.

**What we do:** a short [Privacy for young people](/legal/young-people) page in plain language, linked from the footer ("Under 18?"), the sign-up page and the privacy policy. Forms explain what happens next at the point of use (for example, the submit form explains moderation and the patent warning).

**Actions:** test the wording with young people before launch; add a reading-age check.

## 5. Detrimental use of data

**The standard:** do not use children's data in ways shown to be detrimental to their wellbeing or that go against industry codes or government advice.

**What we do:** no engagement-maximising features: no streaks, badges, notifications, infinite scroll, or "you might also like" feeds based on personal data. Votes fade with age so that piling on does not dominate. Stats are a cookieless daily page count with no personal data. Optional Google Analytics is separate. It stays off unless the person presses Accept analytics, and it is not used to recommend content or to advertise.

**Actions:** keep under review whenever a feature is added.

## 6. Policies and community standards

**The standard:** uphold your own published terms, policies and community standards.

**What we do:** the Terms and Community guidelines are enforced through moderation. Every report goes to a moderation queue; every moderation decision is written to a log with a reason; members can appeal via the [complaints process](/legal/complaints).

**Evidence:** reports, moderation queue and moderation log are built and covered by automated tests.

## 7. Default settings

**The standard:** settings must be "high privacy" by default unless there is a compelling reason otherwise.

**What we do:** high privacy for everyone, with no option to lower it: no public profile, no messages, no location, no personalised ads. Only the display name chosen by the member is shown next to their comments.

**Evidence:** the privacy flags cannot be written by anyone through the API; members cannot change their own safety fields; tests check both.

## 8. Data minimisation

**The standard:** collect and keep only the minimum personal data needed for each element of the service.

**What we do:** we collect an email address, a password (stored as a hash), a display name and an age group. No date of birth, no real name, no photo, no location. Rate-limit records hold a short key (which can include an IP address) and old entries for a key are removed each time that key is checked; a scheduled clean-up of idle keys is still to do. IP addresses are not stored with content. A submitted idea can also be stored as a list of 384 numbers so duplicates can be spotted. That list is made from the title and description only, it is not made for text that was not submitted, and it is deleted with the submission.

**Actions:** confirm retention periods in the DPIA and privacy policy.

## 9. Data sharing

**The standard:** do not disclose children's data unless you can show a compelling reason, taking their best interests into account.

**What we do:** no sale of personal data. Sharing is with processors needed to run the site (hosting, email, the optional bot check) and, only if the person presses Accept analytics, Google for Google Analytics. Analytics is off until that accept. See the [Privacy policy](/legal/privacy-policy).

**Actions:** name each processor in the privacy policy once chosen, with contracts in place. Status: **partly met**.

## 10. Geolocation

**The standard:** geolocation options should be off by default and obvious when on.

**What we do:** the Site does not collect or use location. Origin places shown on idea pages are facts about ideas, not about users.

## 11. Parental controls

**The standard:** if you offer parental controls, tell the child, and give an obvious sign when they are being monitored.

**What we do:** no parental controls or monitoring features are offered. The young people's page tells under-18s they can talk to a parent or trusted adult and where to get help.

## 12. Profiling

**The standard:** profiling should be off by default and only allowed with appropriate protections.

**What we do:** no profiling, no personalised recommendations, no advertising. The People's rank uses vote counts per idea, not a profile of the voter. Optional analytics counts pages only after Accept and does not change what the site shows.

## 13. Nudge techniques

**The standard:** do not use nudge techniques to lead children to give unnecessary data or weaken their privacy.

**What we do:** no dark patterns. Optional fields are clearly marked. Deleting an account is as easy as joining: it is on the account page, needs only the password and the word "DELETE", and takes effect at once. Members can download a copy of their data. The analytics banner has two equal buttons, Accept analytics and Reject analytics. Nothing is pre-ticked. Analytics does not load before a choice.

## 14. Connected toys and devices

**The standard:** connected toys and devices need tools to help conform to the Code.

**What we do:** not applicable. The Site is a website only.

## 15. Online tools

**The standard:** provide prominent, accessible tools to help children exercise their data protection rights and report concerns.

**What we do:** a Report button on every idea and comment (signed in or not); a [complaints and appeals page](/legal/complaints) with timescales and help for under-18s (Childline, Samaritans, 999 in an emergency); self-service data download and account deletion on the account page.

**Actions:** the complaints contact email and postal address are placeholders until the operator supplies them: [COMPLAINTS CONTACT, TODO].

## Review

Review this assessment at least once a year, and before launching any feature that changes contact risk (messages, images, profiles, notifications, location). Sign-off: [NAMED PERSON, TODO], date [TODO].
