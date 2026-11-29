> **DRAFT, not legal advice, not approved. Operator name, address and contact details are placeholders until Damon supplies them. Review before launch.**

# Online Safety Act 2023: Illegal Content Risk Assessment and Reporting & Complaints Procedure

> **Draft, not legal advice, review before launch.** Last updated: [DATE]

**Service:** thebigideas.org (thebigideas.org), a user-to-user service (comments, votes and idea submissions) built on Next.js and Payload CMS
**Provider:** **[OPERATOR NAME: placeholder, Damon to supply]**, **[CONTACT ADDRESS: placeholder]**
**Named person accountable for online safety:** [NAME]
**Assessment date:** [DATE] · **Next review:** [DATE + 12 months], or sooner if there is a significant change (for example adding chat, DMs for all users, or large growth)
**Method:** follows the Ofcom four-step approach (Illegal Content Risk Assessment Guidance and Risk Profiles, Dec 2024)

## 1. Understand the service
- Small (expected users: [<1,000]), [volunteer-run / operator-run, TBC], listing site ranking ideas, with member comments, votes and idea submissions.
- Features: public idea pages; member comments and threaded replies; votes; idea submissions (pre-moderated); report button on ideas, comments, submissions and facts; "suggest a source or correction" on each public fact (signed-in members only, staff-only queue, never published). **No** private messages, public user profiles, image uploads, livestreams, location sharing or recommender feeds.
- No livestreaming, no anonymous posting (an account is needed), no dating or marketplace features, and no recommender feed apart from "latest" and "top".
- Users must be **13 or older**, tick to confirm this and choose an age group (13 to 17 or 18+) at sign-up. No highly effective age assurance is in place (self-declaration only).
- Risk profile factors that apply (Ofcom): posting content (comments, submissions), child users likely (13 to 17). Not present: direct messaging, user profiles, image sharing, user connections.

## 2. Assess the risks (17 priority illegal harms + other illegal content)
| Harm | Likelihood | Impact | Risk level | Reasoning |
|---|---|---|---|---|
| Terrorism | Low | High | Low | Off-topic for the service; no history of this |
| CSEA / grooming | Low | Very high | **Medium** | Users aged 13–17 may be present; no DMs or profiles, but public comments could be used to make contact. Mitigated: all under-18 comments pre-moderated |
| CSAM (image) | Very low | Very high | Low | No image uploads; links in comments are moderated |
| Hate offences | Medium | Medium | **Medium** | Debate about political, religious and social ideas can provoke hostile responses |
| Harassment / stalking / threats | Low–Medium | Medium | Low–Medium | Heated debates |
| Controlling or coercive behaviour | Low | Medium | Low | |
| Intimate image abuse | Low | High | Low | |
| Extreme pornography | Low | Medium | Low | |
| Sexual exploitation of adults | Low | High | Low | |
| Human trafficking / unlawful immigration | Low | High | Low | |
| Encouraging or assisting suicide / self-harm | Low | High | Low | |
| Drugs / psychoactive substances, firearms / weapons | Low | Medium | Low | |
| Fraud and financial offences | Medium | Medium | **Medium** | Memorabilia scams, fake autographs, phishing spam |
| Proceeds of crime | Low | Medium | Low | Stolen memorabilia |
| Foreign interference / false communications | Low | Low | Low | |
| Animal cruelty | Low | Low | Low | |
| IP infringement (not a priority harm) | Medium | Low | Medium (handled under the copyright policy) | |

**Overall: a low-risk small service, with medium risk for CSEA/grooming, hate and fraud.**

## 3. Decide and implement measures
- Terms, guidelines and this procedure are published and linked in the footer of every page.
- Sign-up requires email verification and confirmation that the user is over the minimum age. Accounts found to be under it are deleted.
- New accounts: comments are pre-moderated until a member has [3] approved comments; votes only count once an account is [24 hours] old; per-account and per-IP rate limits.
- Bot protection (Cloudflare Turnstile, planned) on sign-up and forms; vote anomaly flags reviewed by moderators; Report button on every idea, comment, submission and fact. Source or correction suggestions are rate-limited, never published and never change a fact; under-18 suggestions are flagged and always checked first. Dealt-with suggestions (kept as a lead or rejected) are kept for 12 months and then deleted automatically; pending suggestions are not purged; account deletion removes them sooner (Damon decided 6 Nov 2026).
- Moderators review the flag queue at least [daily]. A named moderator: [NAME].
- Watched words to block, flag or require approval for slurs, scam phrases and known CSAM terms.
- CSAM: zero tolerance. Remove the content, preserve evidence as the law requires, report to the IWF and NCA (CEOP), and ban the user. [Consider hash-matching if the service grows.]
- Terrorism and imminent threats to life: remove and report to the police (999 or the Anti-Terrorism Hotline / ACT online).
- Memorabilia: warnings about scams, no off-site payment requests in PMs, and fraud reports are acted on.
- Staff accounts use 2FA.

## 4. Report, review and update
This assessment is recorded here and reviewed annually or when there is a significant change. Records of reports and actions are kept for [2] years.

---

# Children's Access Assessment and Children's Risk Assessment (DRAFT)

> Draft, not legal advice. To be checked against Ofcom's current Protection of Children Codes and guidance before launch.

## A. Children's access assessment
- **Is it possible for children to access the service?** Yes. The Site is open to members aged 13+ and public pages can be read without an account. We do not use highly effective age assurance.
- **Child user condition:** we expect a significant number of 13 to 17 year olds may use it (education-related subject). **We therefore treat the service as likely to be accessed by children** and must carry out the children's risk assessment below and apply relevant children's safety measures.

## B. Children's risk assessment
| Content harmful to children (Ofcom categories) | Likelihood | Impact | Risk | Notes and measures |
|---|---|---|---|---|
| Primary priority: pornography | Low | High | Low | No uploads; all under-18 comments and all submissions pre-moderated; links reviewed |
| Primary priority: suicide, self-harm, eating disorders | Low | Very high | Low–Medium | Pre-moderation for under-18s; report button; signposting (Samaritans 116 123, Childline 0800 1111) |
| Priority: bullying, abuse, hate | Medium | Medium | **Medium** | Guidelines; report button; post-moderation for adults, pre-moderation for under-18s |
| Priority: violent content, dangerous stunts, harmful substances | Low | Medium | Low | Subject matter is ideas/inventions; moderation |
| Non-designated: contact risks (strangers contacting children) | Low | High | Low–Medium | No DMs, no profiles, no location; display name only |

## C. Children's safety measures in place
1. Minimum age 13; age group (13–17 / 18+) captured at sign-up; unknown treated as under 18.
2. High-privacy defaults locked for under-18s: display name only, no public profile, no DMs, no location, no personalised ads or profiling.
3. All comments from under-18s pre-moderated; all submissions pre-moderated for everyone. A local check can mark possible spam, personal details, harmful content or an attempt to instruct the software, and a likely duplicate. That mark is only a note. It never publishes a submission and it never rejects one.
4. Report button on every idea, comment and submission; moderation queue and log; response target [48 hours].
5. Rate limits and vote anti-rigging checks; Turnstile bot check before launch.
6. Age-appropriate privacy information (short version for young people in the Privacy Policy).
7. ICO Children's Code standards considered: best interests, DPIA [to do], age-appropriate application, transparency, detrimental use of data, policies and community standards, default settings, data minimisation, data sharing, geolocation, parental controls (n/a), profiling (off), nudge techniques (none), connected toys (n/a), online tools (report, data download, delete account).

## D. Review
Named person responsible: **[NAME, TODO]**. Review at least annually, before any significant change (for example adding DMs, images or profiles), and when Ofcom updates its codes.

# Reporting & Complaints Procedure

See the separate page: [Reports, complaints and appeals](/legal/complaints). Children's Code standards are assessed in the [Children's Code assessment](/legal/childrens-code-assessment).
