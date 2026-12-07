# LaunchReach

LaunchReach is a full-stack cold-email and startup discovery tool for students and early-career engineers targeting **Indian startups**.

Upload a CV, discover startups ranked by compatibility, understand why each startup matches your profile, explore founder information, generate and edit personalized emails, send a test email to yourself, and track outreach activity.

**Live demo:** https://launchreach.onrender.com

**GitHub repository:** https://github.com/Anjali-27066/LaunchReach

*Note: The application is hosted on Render's free tier. The first request after inactivity may take 30–60 seconds. SQLite data and uploaded files may reset after restarts or redeployments.*

---

## Workflow

| Step | What happens |
|---|---|
| 1. Add background | Upload a PDF/DOCX resume or complete the candidate profile manually. Education, skills, projects, experience, and interests are editable. |
| 2. Discover startups | Startups are ranked using explainable matching scores. Matching skills and reasons are displayed. Search, filtering, and sorting are supported. |
| 3. Explore founders | View founder names, roles, publicly sourced background, LinkedIn profiles, email sources, and verification statuses where available. |
| 4. Generate and review emails | Generate an email using candidate and company information. Edit and save the draft, then send a test email to your own profile address. |
| 5. Track outreach | Manage outreach statuses, follow-up dates, notes, and dashboard statistics. |

## Features

- Candidate profile creation and editing
- PDF and DOCX resume extraction
- 30 Indian startup demonstration records
- 65 founder records across 28 startups
- Explainable weighted startup matching
- Skills, interests, roles, location, and experience-based matching
- TF-IDF cosine similarity for text-based relevance
- Startup search, filtering, sorting, and saved startups
- Founder information and contact-source tracking
- Email syntax and domain MX validation
- Rule-based email generation and editable drafts
- Conditional location-based personalization when candidate and company headquarters cities match
- Test email delivery through Resend or SMTP fallback
- Outreach tracking and dashboard metrics

## Own Database

The startup and founder dataset is maintained in SQLite.

It contains:

- 30 Indian startup demonstration records
- 65 founder records across 28 startups
- Company descriptions, industries, headquarters, technologies, stages, and website information
- Founder names, roles, LinkedIn profiles, email information, and source metadata where available

This is a curated demonstration dataset, not a complete startup directory. Founder details and email leads are not all independently verified.

## How Founder Emails Are Found and Checked

The guiding principle is that a contact is only as trustworthy as its supporting evidence.

1. **Identify the founder:** Use official company leadership pages, About pages, newsroom announcements, and investor information.
2. **Find publicly available contact information:** Use addresses explicitly published in credible public sources.
3. **Record the source:** Store the source associated with each available email address.
4. **Never guess:** Do not present an email constructed from a naming pattern as a confirmed contact.
5. **Validate syntax:** Check whether the email follows a valid format.
6. **Check domain MX records:** Use DNS lookup to determine whether the domain advertises mail servers.
7. **Keep verification conservative:** A domain-level result does not prove that a particular mailbox exists or belongs to the founder.

### Email verification statuses

| Status | Meaning |
|---|---|
| `invalid_syntax` | The email address does not follow the expected format. |
| `no_mx` | The domain does not advertise mail exchange records. |
| `domain_valid` | The domain has MX records. This does not verify the individual mailbox. |
| `unavailable` | No usable email address is available. |
| `unverified` | The address has not passed independent mailbox-level verification. |

**Important:** Syntax validation and MX checks cannot establish mailbox ownership or guaranteed deliverability.

Example API endpoint:

```http
POST /api/email/verify
Content-Type: application/json
```

```json
{
  "email": "name@company.com"
}
```

## Worked Example: Razorpay

The Razorpay founder and role information are based on publicly available company information.

An email address identified through a public WHOIS listing is recorded with its source. However, the listing does not establish that the address belongs personally to the founder.

The domain-level MX result therefore does not justify marking the individual mailbox as verified.

See the detailed research methodology in `docs/research-methodology.md`.

## Email Generation and Personalization

Email drafts are generated using candidate profile information and startup details.

Personalization can include:

- Candidate skills that match the company's technology stack
- Relevant candidate project experience
- Company and industry information
- Matching candidate and company headquarters cities

For example, when the candidate is based in Hyderabad and the startup is headquartered in Hyderabad, the generated draft can mention the company's Hyderabad presence.

Location personalization is conditional. The application does not claim a personal relationship with the founder based only on the company's headquarters.

Email drafts are rule-based and should always be reviewed and edited before external use.

## Email Delivery and Safety

LaunchReach supports test email delivery through:

- **Resend API:** Used when `RESEND_API_KEY` is configured.
- **SMTP fallback:** Uses configured SMTP credentials when the Resend API key is unavailable.

The test-send endpoint is deliberately restricted to the email address in the candidate's own profile.

The Resend integration was tested successfully in production, and a test email was delivered to the candidate's Gmail inbox.

The Resend onboarding sender (`onboarding@resend.dev`) has recipient restrictions. Sending to arbitrary external recipients requires an appropriately verified sending domain.

**LaunchReach does not automatically send cold emails to real founders.** Users can review and edit generated drafts separately.

## Cost per 1,000 Founders

These estimates are illustrative and assumption-based.

| Item | Estimate |
|---|---|
| Founder research | Approximately 5 minutes per founder |
| Research for 1,000 founders | Approximately 5,000 minutes or 83 hours |
| Email syntax validation | Free |
| Domain MX validation | Free using Node.js DNS resolution |
| Hosting | Free tier for demonstration or a small paid server |
| Optional mailbox verification | Depends on provider and current pricing |

The primary cost is research time and the effort required to identify credible public contact sources, rather than the software itself.

Paid mailbox verification is optional and should be considered when the dataset becomes larger.

## Technology Stack

- **Frontend:** React 19, Vite, JavaScript, Tailwind CSS, React Router
- **Backend:** Node.js, Express 5
- **Database:** SQLite using `better-sqlite3`
- **Resume parsing:** `pdf-parse`, `mammoth`
- **Matching:** Weighted scoring, TF-IDF cosine similarity, skills and profile relevance
- **Email generation:** Rule-based templates and profile-based personalization
- **Email delivery:** Resend API, Nodemailer SMTP fallback
- **Testing:** Vitest, Supertest
- **Code quality:** Oxlint

The matching and email-generation workflows do not require a paid or hosted generative AI model.

## Architecture

React and Vite provide the frontend, while Express exposes REST API endpoints.

SQLite stores candidate profiles, startups, founder information, saved startups, email drafts, outreach records, and activity information.

Resume uploads are restricted to PDF and DOCX files, with a maximum upload size of 5 MB.

## Run Locally

Requirements: Node.js and npm.

Clone the repository and install dependencies:

```bash
git clone https://github.com/Anjali-27066/LaunchReach.git
cd LaunchReach
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

Configure the required environment variables if email delivery is needed.

Start the frontend and backend:

```bash
npm run dev:all
```

Open:

- Frontend: http://localhost:5173
- API: http://localhost:3001

Alternatively, run the frontend and backend separately:

```bash
npm run dev
npm run server
```

## Production-Style Local Run

Build the frontend:

```bash
npm run build
```

Start the Express server:

```bash
npm start
```

Open http://localhost:3001.

## Environment Variables

Example configuration:

```env
PORT=3001

# Resend email provider
RESEND_API_KEY=

# SMTP fallback
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
```

Email provider credentials are optional for the core discovery and matching features.

Never commit `.env` files, API keys, or email credentials to GitHub.

## Testing and Code Quality

Run the automated test suite:

```bash
npm test
```

Run lint checks:

```bash
npm run lint
```

Build the production frontend:

```bash
npm run build
```

The current automated test suite contains 13 tests covering startup matching, profile initialization, API workflows, outreach operations, email generation, test-send restrictions, and document uploads.

Latest local verification:

- 13/13 tests passing
- Oxlint: 0 warnings and 0 errors
- Production build successful

## Deployment

The application is deployed as a single Node.js web service on Render.

**Live application:** https://launchreach.onrender.com

Deployment configuration:

| Setting | Value |
|---|---|
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Runtime | Node.js |
| Hosting | Render Free |

Express serves the built frontend and handles the `/api` routes.

### Database persistence

The current Render Free service uses ephemeral storage. SQLite database contents and uploaded files may be lost after restarts or redeployments.

For durable production usage, configure a persistent disk or move to a managed database.

## Limitations

- The startup and founder dataset is a demonstration sample, not a complete directory.
- Founder coverage and publicly available email information vary.
- Not every founder record has an independently verified contact source.
- An MX check cannot confirm that an individual mailbox exists or belongs to a founder.
- Email drafts are template-based and should be reviewed before use.
- Resend's onboarding sender restricts recipients until a sending domain is verified.
- Render's free service can sleep after inactivity and uses ephemeral storage.

## What I Would Build Next

- Stronger mailbox-level verification and contact confidence indicators
- Source URLs and retrieval dates for every founder record
- Periodic checks for outdated founder roles and contact information
- More evidence-backed personalization using verified founder backgrounds, shared educational institutions, and professional connections
- Improved outreach analytics and follow-up recommendations
- Persistent production database storage
- Larger and more frequently updated startup and founder datasets

---

**Built independently as a practical startup discovery and outreach project.**