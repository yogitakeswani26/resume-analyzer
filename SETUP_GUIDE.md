# CareerLens setup guide

## Requirements

- Node.js 20 or newer and npm.
- For persistent accounts/resumes: a Supabase project.
- No external AI key is required for the current rule-based resume analysis and matching features.

## 1. Configure the API

```bash
cd /Users/chetanya/Documents/RESUME-ANALYZER/server
npm install
cp .env.example .env
```

The API uses process-memory storage when `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is blank. This is convenient for local evaluation, but data disappears when the server restarts.

For persistent storage:

1. Create a Supabase project.
2. Run `server/supabase/migrations/0001_careerlens.sql` in the Supabase SQL editor.
3. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `server/.env`.
4. Keep the service-role key on the server. Never add it to client-side variables or commit `.env`.
5. Set `FRONTEND_URL=http://localhost:5173` for local development.

The example environment file documents optional Sentry/Groq settings. The core CareerLens analysis flow does not depend on a hosted AI provider.

Start the API:

```bash
npm run dev
```

It listens on port `3001` by default. Set `PORT` to change the port and `HOST` to choose the bind address. The default host is `0.0.0.0` for deployment; local smoke checks can use `HOST=127.0.0.1`.

## 2. Configure the client

```bash
cd /Users/chetanya/Documents/RESUME-ANALYZER/client
npm install
cp .env.example .env
```

Set `VITE_API_URL=http://localhost:3001` if the server is on its default address, then start Vite:

```bash
npm run dev
```

Open `http://localhost:5173`.

## 3. Use the workspace

1. Register or sign in.
2. Upload a PDF, DOCX, or TXT resume up to 10 MB.
3. Optionally paste a target role and full job description during upload.
4. Review category scores and extracted-text checks.
5. Compare with job descriptions, review the tailored text draft, and verify every line before using it.
6. Use interview, project, roadmap, application, builder, and pasted-profile tools as needed.

The resume builder uses browser print/save-as-PDF; it does not change the original upload. The application board, builder draft, roadmap checklist, and interview session count are browser-local and are not included in server account export.

## 4. Validate changes

```bash
# client/
npm run build
npm run lint

# server/
npm run typecheck
npm run build
npm test -- --runInBand
```

The automated tests target core parsing/scoring/matching and validators. API and visual browser checks should also be performed when the local runtime permits them.

## Data and scoring limitations

- Resume and ATS scores are transparent text-based estimates, not employer ATS results or hiring predictions.
- Text extraction cannot confirm visual layout, reading order, columns, or image-only content.
- Skill presence is a keyword match and does not indicate proficiency.
- Tailoring reorders extracted information; it does not create missing qualifications or metrics.
- Project URLs and profile URLs are not fetched. Profile checks operate only on text the user pastes.
- Mock interview feedback measures simple answer-structure signals and does not assess technical correctness.
