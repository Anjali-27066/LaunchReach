# LaunchReach

LaunchReach is a full-stack startup discovery and cold-outreach workflow for students and early-career professionals interested in Indian startups.

## Run locally

```bash
npm install
npm run dev:all
```

Open `http://localhost:5173`. The API runs at `http://localhost:3001`.

## Features

- Candidate profile editing and PDF/DOCX resume extraction
- 30 seeded Indian startup demonstration records
- Explainable weighted matching using skills, interests, roles, location, and experience
- Startup detail, save, search, filter, and sort flows
- Rule-based offline email generation and editable drafts
- Safe test-send restriction
- Outreach status tracking and database-backed dashboard metrics

## Architecture

React and Vite provide the application shell. Express provides REST APIs. SQLite is persisted through `better-sqlite3` in `launchreach.db` in the project directory. Resume uploads are limited to 5 MB and are handled with `pdf-parse` or `mammoth`.

## Database

The initialization script creates `users`, `candidate_profiles`, `startups`, `founders`, `saved_startups`, `email_drafts`, `outreach_records`, and `activity_logs`.

## Testing

```bash
npm test
npm run build
npm run lint
```

## Environment

Copy `.env.example` to `.env`. SMTP variables are optional. This assignment intentionally does not send email to real founders; test-send requests are simulated unless separately integrated.

## Contact methodology

Founder contacts should be identified only from official company pages or public professional profiles:

1. Identify the founder from an official company source.
2. Find any publicly published business contact.
3. Verify the official company email domain.
4. Validate syntax.
5. Validate MX records.
6. Use permitted verification credits if needed.

Syntax validation only checks formatting. MX validation checks whether a domain advertises mail servers. SMTP and inbox-level verification may indicate configuration or mailbox reachability but do not guarantee actual deliverability.

For 1,000 founders, estimate research labour, public-data discovery, verification credits, and infrastructure separately.

## Deployment

Deploy the frontend to a static host and run the Express API on a persistent server or container. Mount SQLite on a persistent volume and set `DB_PATH` to that mounted path. Do not use ephemeral serverless storage for SQLite.
