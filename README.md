# BECOME 2 — Calendar-first personal development

Responsive web app with Node.js API functions, MongoDB Atlas cloud accounts, local browser demo, and private achievement references. It replaces the old Python/SQLite server; the old project can stay intact.

## Run locally (no database or package installation needed for demo)
Requires Node.js 24. Open a terminal at the project root:

```bash
npm run dev
```

Visit http://localhost:8000 and click **Try local demo**. If the port is busy: `PORT=8001 npm run dev`. Local demo uses browser storage, not your cloud account. Maps require internet; live news needs the installed dependencies and access to the RSS source.

For cloud testing, install dependencies, copy `.env.example` to `.env.local`, and set your real MongoDB Atlas URI before running:

```bash
npm install
cp .env.example .env.local
# Edit .env.local. Never commit it.
npm run dev
```

Use a dedicated MongoDB database user restricted to read/write the `become` database, not the Atlas login or a cluster admin account. Atlas requires network access from the runtime. For Vercel, use restricted egress IPs/private connectivity when supported; if your plan uses dynamic egress and you choose to permit all IP addresses, that broadens the network exposure, so use strong database credentials and TLS, and scope the user exclusively to this database. Never embed the URI in client-side JavaScript or commit it.

## Deploy to Vercel
1. Create or select an Atlas cluster. Under Database Access add a dedicated database user, and configure Network Access for your deployment. Copy the Drivers connection string and replace the password placeholder with the URL-encoded password.
2. From this project directory install dependencies and test: `npm install && npm test`.
3. Sign in to Vercel and link a project:
   ```bash
   npx vercel login
   npx vercel link
   ```
4. Add `MONGODB_URI` and `MONGODB_DB` (value: `become`) in the Vercel project Settings → Environment Variables for Production and any desired Preview environment. Set `ALLOW_REGISTRATION=true` if reviewers should be able to register. Don't share your URI in chat or screenshots.
5. Deploy:
   ```bash
   npx vercel --prod
   ```
6. Open the real URL printed by Vercel. Test signing up, signing in, saving and reloading a goal, and confirming a second account cannot see it. Test publish/unpublish and invite a second account before distributing the URL. Set deployment protection so intended outside reviewers can visit the production site.

Vercel preset: Other; root: project root; output directory: public. Functions reside in api/. No separate Python or persistent server is needed. Public URL does not mean public database records.

## Goal logic
- Six areas: education, finances, work, knowledge, health, personal growth.
- Habit: recurring action; measurable: savings in ZAR, modules, pages, minutes or arbitrary units; programme: one step per scheduled date (last step repeats).
- Select start, deadline and weekday schedule. A day is completed only when the user confirms all guided checks and reaches the daily amount; otherwise it is missed. A prior scheduled day without a check-in is missed. The deadline and original plan do not roll forward; actions can only be logged on their local current date. After a goal has started, its schedule, metrics and steps cannot be changed through the UI. A whole goal is achieved when all scheduled days are complete (habit/programme) or the cumulative amount reaches the target (measurable); deadline passed without achievement is a missed goal. Individual misses remain even if a measurable target is met later.
- Check-in includes pre/post confidence, task-specific questions, amount, difficulty and notes.
- View calendar history, category and quantitative progress.
- Reading list: save a link or note, classify, change reading status, record takeaways. World, business and technology headline feeds are attempted via BBC RSS; provider/network availability varies. Curated source links and manual entry work without the feed.
- Map: OpenStreetMap tiles using Leaflet, manual coordinates, optional device location. No continuous GPS tracking.
- Finance entries are manually recorded; no bank connection, payment or investment advice.

## Achievements and references
Cloud only. Create an achievement manually or from a completed goal. Publish that achievement explicitly. Copy the public link, or tag a reviewer by email and privately send the generated single-use invitation link (valid 7 days). The invited person opens the link, creates an account or signs in with the matching email, submits a reference. You approve or hide it. Unpublishing hides the whole public page. Invitation email is not public. Email delivery is manual, and email ownership/identity is not independently verified. These are self-reported achievements and invited account-holder references, not professionally verified credentials.

## Migrate the earlier BECOME version
If the original Python app saved data to SQLite:
```bash
python3 scripts/export-v1.py ~/become/become/backend/become.db workspace-v1.json
```
Then sign in to the intended V2 account or enter local demo, Settings → Import JSON. Import replaces current workspace; export it first. V1 data had adaptive rather than strict schedules, so migrated calendar dates are interpreted using the original planned dates. V1 check-ins outside the original schedule and duplicate same-date check-ins are omitted. The original database is never modified. Export to JSON is available at any time. Achievement records are separate from workspace exports.

## Project structure
```text
become-v2/
├── api/                  Vercel serverless HTTP routes
├── server/               MongoDB, session auth, HTTP validation
├── public/
│   ├── src/              Browser models, API state, views, UI helpers
│   ├── index.html
│   └── style.css
├── scripts/              Local server, syntax checker, old-data exporter
├── tests/                Model and authentication unit tests
├── package.json
├── vercel.json
└── .env.example
```

## Security and limits
Scrypt password hashing, random session tokens stored as SHA-256 digests, HttpOnly/SameSite cookies, Secure on Vercel, login/register attempt throttling, per-user MongoDB workspace documents and revision checks. Origin checks protect state-changing routes; request size and schema validation apply. Public achievements are separate from private workspace data. No password reset, verified email, production abuse monitoring, remote backups, notification service, offline sync, live financial feeds, AI-generated plans, or native Android/iOS build. Workspace changes sync across signed-in devices when reloaded; conflicting saves are rejected. Responsive mobile web is the first release. Do not treat the application as a production-secure system before configuring and auditing the deployment.
# habits
# habits
# habits
