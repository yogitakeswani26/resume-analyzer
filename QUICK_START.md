# CareerLens quick start

## Start the API

```bash
cd /Users/chetanya/Documents/RESUME-ANALYZER/server
npm install
cp .env.example .env
npm run dev
```

With `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` blank, the API uses an in-memory development database. That data resets when the server stops.

## Start the web app

In a second terminal:

```bash
cd /Users/chetanya/Documents/RESUME-ANALYZER/client
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`, create an account, and upload a PDF, DOCX, or TXT resume (maximum 10 MB). The upload flow runs text extraction, scoring, and practice-question generation, then opens the result page.

For persistent account and resume data, configure Supabase using [SETUP_GUIDE.md](SETUP_GUIDE.md) and run `server/supabase/migrations/0001_careerlens.sql`.

## Checks

```bash
# client/
npm run build
npm run lint

# server/
npm run typecheck
npm run build
npm test -- --runInBand
```

ATS and role-match scores are estimates from text signals. They do not reproduce a specific employer's system or guarantee an outcome.
