# CareerLens client

React 18 + TypeScript + Vite web application for the CareerLens career workspace.

## Start

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL=http://localhost:3001` in `.env` when the API is running locally on its default port.

## Build and lint

```bash
npm run build
npm run preview
npm run lint
```

## Main areas

- `src/components/CareerLayout.tsx`: signed-in navigation, feature search, and theme switch.
- `src/pages/Dashboard.tsx`: account-backed overview using actual saved resumes and analysis.
- `src/pages/ResumeLibrary.tsx` and `src/pages/Analyze.tsx`: upload, automatic analysis, score details, and job matching.
- `src/pages/JobMatcher.tsx`, `ResumeBuilder.tsx`, `CareerTools.tsx`, and `ExtendedTools.tsx`: remaining career tools.
- `src/services/api.ts`: API client; auth tokens are attached to requests and refreshed after eligible 401 responses.
- `src/index.css`: responsive CareerLens design system and print rules.

Workspace text and controls use a 14px minimum for readability. The resume sheet preview keeps compact print typography (13px, or 12.5px in compact spacing mode); compact spacing does not guarantee a one-page export.

The application tracker, builder draft, roadmap checklist, interview-session count, and theme preference are stored in browser local storage. The UI labels this persistence scope. Resume text and analysis use the authenticated API.
