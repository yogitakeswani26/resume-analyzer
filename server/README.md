# CareerLens API

Express + TypeScript API for authentication, resume parsing, text-based readiness scoring, job comparison, and career practice features.

## Start

```bash
npm install
cp .env.example .env
npm run dev
```

With Supabase URL/service key unset, the server uses in-memory storage, which resets on restart. To persist accounts and resumes, configure Supabase and apply `supabase/migrations/0001_careerlens.sql`.

## Checks

```bash
npm run typecheck
npm run build
npm test -- --runInBand
```

## Frontend CORS

Set `FRONTEND_URL` to the deployed frontend origin. Add any other permanent frontend origins as a comma-separated list in `FRONTEND_URLS`. Preview origins matching `https://resume-analyzer-client-<deployment>-yogita-keswani.vercel.app` are also accepted.

## Main endpoints

All endpoints use `/api/v1` as their prefix.

| Area | Method and route | Purpose |
|---|---|---|
| Auth | `POST /auth/register`, `POST /auth/login` | Create session |
| Auth | `GET /auth/profile`, `PUT /auth/profile` | Read/update account name |
| Auth | `GET /auth/export`, `DELETE /auth/account` | Export or delete account data |
| Resumes | `POST /resumes/upload`, `GET /resumes`, `GET /resumes/:id`, `DELETE /resumes/:id` | Upload, list, read, delete |
| Analysis | `GET /analysis/:resumeId`, `POST /analysis/analyze` | Read or run analysis |
| Analysis | `POST /analysis/compare/:resumeId`, `POST /analysis/tailor/:resumeId` | Compare and create text-first draft |
| Analysis | `POST /analysis/compare-versions` | Compare two text versions using the same score rules |
| Analysis | `POST /analysis/improve-bullet` | Improve a supplied bullet without new facts |
| ATS | `POST /ats/score/:id`, `/ats/check/:id`, `/ats/match/:id` | Text-readiness checks |
| Interview | `/interview/questions/:id`, `/interview/technical/:id`, `/interview/behavioral/:id`, `/interview/evaluate` | Practice prompts and structure feedback |
| Projects | `POST /projects/analyze` | Review user-entered project details |

Resume and analysis routes enforce account ownership. The Supabase service-role key is server-only. The database migration enables RLS; requests go through the authenticated API.

## Scoring boundaries

Resume readiness categories total 100 points: Structure 15, Skills 20, Projects 20, Experience 15, Education 10, Content Quality 10, and ATS Readability 10. The ATS signal and job match are text-based estimates. They do not reproduce a particular employer's system, inspect original PDF layout, measure skill proficiency, or predict hiring outcomes. Project/profile URLs are not fetched.
