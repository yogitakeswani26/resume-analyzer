# CareerLens

CareerLens is a resume and career workspace built around explainable text analysis. It helps a user review extracted resume content, compare it with a job description, prepare project explanations, practice interview answers, and organize job applications.

## Product features

- Upload PDF, DOCX, or TXT resumes up to 10 MB and run the initial analysis automatically.
- Review a 100-point resume readiness estimate split across Structure (15), Skills (20), Projects (20), Experience (15), Education (10), Content Quality (10), and ATS Readability (10).
- See extracted skills, section checks, practical suggestions, repeated wording signals, and text extraction limitations.
- Compare resume text with a pasted job description and generate a text-first draft that reorders existing information. Missing skills, employers, responsibilities, and metrics are not inserted.
- Edit a printable resume draft, save role-specific versions, compare changes, improve a supplied bullet, review claim evidence, inspect project details, and practice categorized interview questions.
- Create a role checklist/roadmap, track applications, and review pasted LinkedIn/GitHub text.
- Use a responsive CareerLens dashboard with a light/dark theme.

The core scoring, matching, and writing suggestions are rule-based. Scores are estimates from extracted text, not scores from a company's ATS, hiring predictions, or proof of skill proficiency. LinkedIn/GitHub URLs are not fetched. Interview answer feedback checks simple structure signals, not technical accuracy.

Job matching checks recognized whole terms in extracted resume text (so `SQL` does not count merely because `PostgreSQL` appears). Recognized wording aliases are shown as partial matches. Required/preferred classification recognizes headings such as `Required Technical Skills` (including Markdown headings) and cues such as “is preferred” or “a plus”; review the original job description and treat all results as estimates.

## Stack and folders

- `client/`: React 18, TypeScript, Vite, React Router, Zustand, Axios, Lucide, and the CareerLens responsive design system.
- `server/`: Express, TypeScript, JWT, bcrypt, PDF/DOCX/TXT parsing, resume analysis, ATS text checks, job matching, and interview/project services.
- `server/supabase/migrations/0001_careerlens.sql`: Supabase schema for persistent account and resume data.

## Run locally

Use Node.js 20 or newer. Open separate terminals:

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

The client opens at `http://localhost:5173`; the API listens on `http://localhost:3001` by default. Set `VITE_API_URL` in `client/.env` if the API uses another address.

For local evaluation without a Supabase database, leave `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` empty. The server then uses a process-memory database: data disappears when it restarts. To keep account and resume data across restarts, create a Supabase project, run the migration above, and set the URL and service-role key in `server/.env`. Keep the service-role key on the server; never put it in a `VITE_` variable.

## Useful commands

```bash
# client/
npm run dev
npm run build
npm run preview
npm run lint

# server/
npm run dev
npm run typecheck
npm run build
npm test -- --runInBand
```

The unit suite covers the core resume parser, score engine, matcher/tailoring, and input validators. Current unit coverage is focused on those paths; the full API/UI is not covered by unit tests. A disposable local API smoke run also checked upload-time scoring, job comparison, truth-preserving tailoring, question retrieval, project analysis, account ownership, export, and test-account deletion.

## Routes

Public: `/`, `/login`, `/register`.

Signed-in workspace: `/dashboard`, `/resumes`, `/analyze` (recent analysis center), `/analyze/:resumeId`, `/jobs`, `/builder`, `/improver`, `/truth-check`, `/skills`, `/interviews`, `/projects`, `/roadmap`, `/applications`, `/profile`, `/settings`.

Saved job comparisons, resume versions, the application tracker, builder draft, truth-check notes, roadmap checklist, and interview session count are saved in this browser. Settings identifies browser-only data and includes account export and account deletion controls.
