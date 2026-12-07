
# LaunchReach

LaunchReach is a full-stack startup discovery and cold-outreach workflow for students and early-career professionals interested in Indian startups.

## Run locally

```bash
npm install
npm run dev:all
```

Open http://localhost:5173. The Express API runs at http://localhost:3001.

## Features

- Candidate profile editing and PDF/DOCX resume extraction
- 30 seeded Indian startup demonstration records
- Explainable weighted matching using skills, interests, roles, location, and experience
- Startup detail, save, search, filter, and sort flows
- Rule-based offline email generation and editable drafts
- Safe test-send restriction
- Outreach status tracking and database-backed dashboard metrics
- Founder email syntax and domain MX checks

## Architecture

React and Vite provide the frontend. Express provides REST APIs. SQLite is persisted through `better-sqlite3`. Resume uploads are limited to 5 MB and are handled with `pdf-parse` or `mammoth`.

## Database

The initialization script creates:

- `users`
- `candidate_profiles`
- `startups`
- `founders`
- `saved_startups`
- `email_drafts`
- `outreach_records`
- `activity_logs`

The current dataset contains 30 seeded Indian startup demonstration records and 65 founder records across 28 startups. Founder details and email leads are not all independently verified.

## Testing

```bash
npm test
npm run build
npm run lint
```

## Environment

Copy `.env.example` to `.env`. SMTP variables are optional.

This assignment intentionally does not send emails to real founders. Test-send requests are simulated and restricted to the candidate's own profile email.

## Founder contact methodology

Founder contacts should be identified from official company pages, public professional profiles, and credible public sources.

1. Identify the founder using an official company source.
2. Look for publicly published business contact information.
3. Record the source for each contact.
4. Validate email syntax.
5. Check whether the domain has MX records.
6. Use permitted mailbox-verification services if stronger verification is needed.

Syntax validation only checks formatting. MX validation confirms that a domain advertises mail servers; it does not prove that a specific mailbox exists, belongs to the founder, or is deliverable.

For 1,000 founders, research labour, public-data discovery, verification credits, and infrastructure should be estimated separately.

## Deployment

The application can be deployed with the frontend on a static host and the Express API on a persistent server or container.

SQLite requires persistent storage. Mount a persistent volume and configure the database path accordingly. Do not use ephemeral serverless storage for SQLite.
