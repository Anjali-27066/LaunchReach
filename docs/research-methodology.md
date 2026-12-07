# LaunchReach — Startup Research & Founder Email Methodology

## 1. Objective

LaunchReach helps students and early-career professionals discover relevant Indian startups, identify publicly documented founders, prepare personalised outreach drafts, and track outreach activity.

The research process prioritises public sources, traceability, low cost, and honest reporting of contact-data confidence.

## 2. Startup and founder discovery

The current demonstration dataset contains 30 Indian startup records and 65 founder records across 28 companies.

Founder names and roles are collected from publicly accessible company sources wherever available. Preferred sources include:

1. Official company leadership and About pages.
2. Official company newsroom and press releases.
3. Official investor-relations pages and company announcements.
4. Reputable public business publications when primary sources are unavailable.

Each founder record should retain its source URL and a concise description of the publicly documented information.

Records without adequate source evidence should not be represented as independently verified. The dataset is a demonstration research sample, not a complete directory of Indian startups.

## 3. Founder email discovery

The preferred discovery order is:

1. Look for a founder's contact address on an official company website or public professional page.
2. Check official company contact pages and publicly available announcements.
3. Inspect public domain-registration records only as a secondary lead. These may identify an administrative or technical contact rather than a founder.
4. Record the exact source and the context in which the address appeared.
5. Do not guess email addresses from naming conventions and present them as confirmed contacts.

A publicly visible address is not automatically a founder's personal or preferred outreach address.

## 4. Email validation process

LaunchReach implements two lightweight checks:

### Syntax validation

A regular expression checks whether the address has a basic email structure, including a local part, @ symbol, and domain.

Possible result:
- invalid_syntax

### Domain mail-server validation

The application checks whether the email domain publishes DNS MX records using the Windows Resolve-DnsName utility.

Possible results:
- domain_valid: MX records were found.
- no_mx: no MX records were returned.
- unavailable: the DNS lookup could not be completed.
- invalid_syntax: the address failed the syntax check.

The check does not send an email, perform SMTP mailbox verification, or establish that a specific mailbox exists.

Therefore, domain_valid must never be interpreted as mailbox_verified. The current DNS implementation uses PowerShell and is Windows-specific.

## 5. Worked research example: Razorpay

Founder: Harshil Mathur  
Publicly documented role: CEO and Co-founder.

Identity and role source:
https://razorpay.com/newsroom/leadership-team/

A public WHOIS listing for razorpay.com displayed harshil@razorpay.com as an administrative/technical contact:
https://who.is/whois/razorpay.com

This listing does not establish that the address belongs to Harshil Mathur personally or that the mailbox accepts messages.

The application DNS check found MX records for razorpay.com. The result was domain_valid.

Recorded contact status: unverified.

This example demonstrates why source provenance, domain validation, and mailbox ownership must be treated as separate facts.

## 6. Cost per 1,000 founder records

The current implementation uses:
- Public company websites and other accessible public sources for manual research.
- Local application code for syntax validation.
- DNS MX lookups through the Windows operating system.
- SQLite for local data storage.

Estimated incremental API and email-verification service spend: $0 per 1,000 records, assuming manual public-source research and locally available DNS resolution.

This estimate excludes researcher labour, internet access, hosting, electricity, and the cost of maintaining the dataset. It is not a claim that researching and verifying 1,000 founders requires no labour.

No paid email-verification provider is currently integrated. A paid provider would introduce an additional cost that depends on its current pricing and usage limits.

## 7. Responsible outreach and privacy

- Use publicly available professional contact information only.
- Preserve the source and confidence status for every discovered address.
- Do not treat guessed, administrative, or generic company addresses as verified founder contacts.
- Do not send unsolicited messages as part of the research or validation process.
- Review and edit generated messages before sending.
- Use test-send functionality only with the candidate's own email address.
- Provide a way to track outreach and avoid repeated contact.

## 8. Current limitations and future improvements

Current limitations:
- The dataset is a curated demonstration sample, not a comprehensive startup directory.
- Founder source coverage and contact availability vary by company.
- Only a small number of addresses have been researched as contact leads.
- DNS MX validation cannot confirm mailbox existence, ownership, or deliverability.
- The current DNS utility is Windows-specific.

Future improvements:
- Expand founder research with source URLs and dated evidence.
- Add cross-platform DNS validation.
- Integrate an optional mailbox-verification provider only after evaluating its cost, privacy terms, and accuracy.
- Add source-quality and confidence indicators to founder profiles.
- Periodically review records for outdated roles and contact information.

---

**Methodology principle:** A contact is only as trustworthy as its evidence. LaunchReach distinguishes public identity sources, discovered contact leads, domain-level validation, and confirmed mailbox ownership rather than presenting them as equivalent.
