# BriefReady Frontend

React + Vite + TypeScript + Tailwind CSS frontend for **BriefReady** — connecting directly to the FastAPI backend to turn vague client messages into verified, versioned project briefs.

## Features

All four stages of the BriefReady workflow (**Paste. Check. Ask. Agree.**):

1. **Paste & Analyze** — Paste raw client messages or try clickable samples (vague request, bakery website with exclusion, contradiction example). Displays live backend processing info and an explicit privacy notice that raw messages are never stored.
2. **Review & Quote Verification** — Readiness summary bar, prominent Contradictions banner, inline quote highlighter powered by backend `quote_span` character offsets, 6 editable checklist finding cards with manual status overrides and Quote Check badges, plus a dedicated Exclusions section.
3. **Focused Questions & Client Reply** — Generates 1 focused editable question per `unclear` or `missing` item, includes a **Copy Questions** button for manual sending, and a **Paste Client Reply** box wired to `POST /api/v1/analyze/incorporate`.
4. **Approved Briefs & Change Tracking** — Saves structured, versioned briefs to SQLite via `POST /api/v1/briefs`, lists and views saved briefs (`GET /api/v1/briefs`, `GET /api/v1/briefs/{brief_id}`), exports Markdown, and diffs follow-up client messages via `POST /api/v1/briefs/{brief_id}/check-changes`.

## Setup

### 1. Start the FastAPI backend

```bash
cd ../backend
uvicorn app.main:app --reload
```

By default the backend listens on `http://localhost:8000` with CORS allowed for `http://localhost:5173`.

### 2. Configure environment variables (optional)

Copy `.env.example` to `.env` if your backend runs on a different URL:

```bash
cp .env.example .env
```

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

### 3. Install dependencies & run

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start Vite dev server on port 5173       |
| `npm run build`   | Type-check (`tsc -b`) and build `dist/`  |
| `npm run preview` | Preview the production build locally     |

## Project Structure

```text
frontend/
├── .env.example
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── api/client.ts                # Typed fetch wrapper for all FastAPI endpoints
    ├── types/api.ts                 # TypeScript interfaces matching backend/app/schemas.py
    ├── utils/brief.ts               # Readiness math, highlight spans, copy/markdown helpers
    ├── components/
    │   ├── Header.tsx               # Top bar, workspace tabs, live /health indicator
    │   ├── StageStepper.tsx         # 4-stage "Paste / Check / Ask / Agree" stepper
    │   ├── StatusBadge.tsx          # Confirmed / Unclear / Missing & Quote Check badges
    │   ├── QuoteHighlighter.tsx     # Inline character-span highlighter
    │   ├── PasteAnalyzeStep.tsx     # Stage 1 screen
    │   ├── ReviewStep.tsx           # Stage 2 screen
    │   ├── QuestionsReplyStep.tsx   # Stage 3 screen
    │   ├── ApproveSaveStep.tsx      # Stage 4 screen
    │   └── SavedBriefsView.tsx      # Saved briefs browser + Check Changes panel
    ├── App.tsx
    ├── main.tsx
    └── index.css                    # Tailwind v4 theme & editorial typography tokens
```
