# ICO data protection fee: self-assessment for a read-only launch (draft, not legal advice)

Prepared 16 Nov 2026 for Damon. The case: The Big Ideas goes live in read-only `PORTFOLIO_MODE`, run by Damon as an individual. There are no public accounts, no analytics and no tracking cookies. The only answer that counts is the ICO's own self-assessment at https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee-self-assessment/. It takes a few minutes, and only Damon can complete it, because it asks about him.

**Update, 28 Nov 2026.** The site can now load Google Analytics 4, but only after a visitor presses Accept analytics, and only if `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set at build time. Nothing is live from that change. If Damon switches it on, Google receives analytics data and he should answer the ICO's questions with that included. See [analytics-and-cookies.md](analytics-and-cookies.md). The conclusion below (a fee is still likely) does not become an exemption because of this.

## Conclusion
**Likely yes: Damon would need to pay the fee, probably tier 1 (£52 a year, or £5 less by direct debit).** The reasons:
1. A public website isn't "purely personal or household". The ICO says data protection law doesn't apply to "purely personal or household activity, with no connection to a professional or commercial activity". It also says that posting to "a public account, viewable by an indefinite number of people... is likely to go beyond personal use". A site open to everyone is in the second group. It is also part of Damon's portfolio for job applications, which ties it to professional activity.
2. The site still handles personal data even in read-only mode (see the list below). Damon decides why and how, so he is the controller. The ICO says: "If you are a controller and the exemptions don't apply to you, you will have to pay the fee."
3. None of the fee exemptions fits:
   - **Not-for-profit:** this only covers an organisation set up as not-for-profit, and only for data needed for its membership or support and its members' activities. A public reference website doesn't fit.
   - **Personal, family or household affairs:** doesn't fit, for the reason in point 1.
   - **Advertising, marketing and PR, staff administration, accounts and records:** these only apply when that is *all* you process data for. Publishing the site and its logs is a separate purpose.
   - **Public register, judicial functions, no computer, elected representatives:** don't apply.
4. The fee tier: tier 1 is for up to £632,000 turnover or no more than 10 staff, and the fee is £52. The ICO also warns that it treats everyone as tier 3 (£3,763) "unless and until they tell us otherwise", so the self-assessment matters.

**Being exempt from the fee wouldn't remove the other duties.** The ICO says that "even if you are exempt from paying a fee, you still need to comply with your other data protection obligations". So the privacy notice, the DPIA, security and handling rights requests are needed either way.

**What would change the answer:** if the site processed no personal data at all, which isn't realistic for a public website, or if it were run by a body that fits the not-for-profit exemption.

## ICO pages used (all opened 16 Nov 2026)
- Data protection fee self-assessment: https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee-self-assessment/ ("organisations (including sole traders) that use personal information need to pay a data protection fee, unless they are exempt")
- Exemptions: https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee/exemptions (the list of exempt purposes, "only for one (or more) of the following purposes", and the "still need to comply" line)
- Not-for-profit question in the self-assessment: https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee-self-assessment/shared/questions/nfp/ (the four conditions)
- Guide to the data protection fee: https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee/ (the tiers, £52, £78 and £3,763, and the tier-3 default)
- Data protection fee FAQs: https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee/data-protection-fee-faqs/ ("If you are a controller and the exemptions don't apply to you, you will have to pay the fee")
- Registration FAQs: https://ico.org.uk/for-organisations/data-protection-fee/faqs-data-protection-fee-payment-and-online-registration/ (a fee is needed each year, with penalties of up to £4,000; "If you hold personal information for business purposes on any electronic device, you may need to pay")
- A guide to the data protection exemptions: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/exemptions/a-guide-to-the-data-protection-exemptions/ (domestic purposes are outside the UK GDPR only when "purely personal or household" with "no connection to a professional or commercial activity")
- Taking photos in schools: https://ico.org.uk/for-the-public/schools/photos/ (posting to "a public account, viewable by an indefinite number of people... is likely to go beyond personal use")

## Where the site still handles personal data in portfolio mode
Checked against the code on 16 Nov 2026.
1. **Hosting and CDN logs.** The host, and Cloudflare, which the site needs in front of it for client IPs, will log visitors' IP addresses, user agents and URLs. These are personal data. The host and Cloudflare act as processors, so their terms (the data processing agreement and log retention) need checking once Damon picks hosting.
2. **Our own server log.** `/tmp/tbi-server.log`, or whatever log the host keeps, has Next.js output. The app doesn't log IP addresses itself, but the platform's request logs may.
3. **Search rate limit.** `/search` keeps a throttle key `search:<IP>` in the `rate_limit_events` table. Keys are pruned after about 24 hours. This is the main place the app itself stores IP addresses in portfolio mode. The duplicate check at `/actions/similar` does the same, but it's only used by the submit form, which is off.
4. **Visit counter: now off in portfolio mode** (this change). Before, `/track` also kept `hit:<IP>` throttle keys. The `page_hits` table only ever held day, path and count.
5. **Logout cookie.** `/api/users/logout` stays allowed. It only clears the `payload-token` cookie and sets nothing new. No other cookies are set in portfolio mode, because sign-in is refused.
6. **Accounts already in the database.** The staff admin account (Damon) and any accounts created before launch stay in the `users` table, even though nobody can sign in while portfolio mode is on. Anything e2e tests create is removed by `scripts/e2e.mjs --cleanup`.
7. **Content about named people.** Idea pages name inventors and credited people, some of them living (for example the mRNA vaccine, public-key cryptography and microcredit records). Publishing names linked to sourced facts is processing personal data. This is the strongest reason the site isn't "purely personal".
8. **Backups.** `scripts/backup.sh` dumps contain all of the above (accounts, rate-limit rows, content), and copies go to Damon's PC.
9. **Contact by email.** Complaints, takedown and data-rights requests reach Damon by email. The address on the legal pages is still a placeholder. Messages will hold senders' names and addresses.
10. **Third-party frames, only after a click.** An OWID chart loads from ourworldindata.org only when a reader clicks, so OWID then sees that reader's IP. No idea has an OWID chart yet.
11. **Account export and delete.** These routes stay switched on in portfolio mode for data rights, but they need a signed-in user, and sign-in is off.
