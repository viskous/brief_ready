# BriefReady

> **"Agree before you build."**
> Built by **Team Covenant** for the **BuildWithBold Hackathon** (Galgotias University).

BriefReady turns vague client messages into verified, agreed, and versioned project briefs before work begins—catching missing details, unverified quotes, contradictions, and post-approval scope creep.

## What It Does

**Paste → Extract → Quote Check → Find Gaps → Focused Questions → Dated Brief Approval → Change Tracking**

1. **Paste** — Drop in a raw client message from email, Slack, or WhatsApp. Processed strictly in memory (**raw messages are never stored**).
2. **Extract** — Pulls structured requirements and explicit out-of-scope exclusions against a 6-point website checklist (`project_type`, `style`, `timeline`, `pages_features`, `content_assets`, `completion_criteria`).
3. **Quote Check** — Verifies every extracted quote against the original message and returns exact character spans (`start`, `end`, `matched_text`) for visual verification, flagging unmatched quotes for human review.
4. **Find Gaps & Contradictions** — Classifies each checklist item as `confirmed`, `unclear`, or `missing`, downgrades vague terms (e.g., *"modern"*, *"quickly"*), and flags conflicting statements (e.g., single-page vs. separate pages).
5. **Focused Questions** — Surfaces one targeted question per open decision (with manual copy-to-send) and merges client replies back into prior findings without losing confirmed items.
6. **Dated Brief Approval** — Saves only structured, approved briefs with a UTC timestamp and version number to SQLite (`briefready.db`).
7. **Change Tracking** — Compares follow-up client messages against any saved approved brief to surface `added_scope`, `modified_scope`, `added_exclusion`, and `removed_exclusion`.

## Repository Structure

```text
brief_ready/
├── backend/    # FastAPI API, quote verifier, gap analyzer, contradiction detector, SQLite brief store
├── frontend/   # React + Vite + TypeScript + Tailwind CSS web workspace
├── ml/         # Training datasets, evaluation harness, and Qwen2.5-1.5B-Instruct LoRA scripts
└── docs/       # API reference (docs/api-contract.md)
```

See [docs/api-contract.md](docs/api-contract.md) for the full REST API reference and schemas.

## Quickstart (Local Dev)

### 1. Backend (`http://127.0.0.1:8000/docs`)

Requires Python 3.11+ and [uv](https://docs.astral.sh/uv/). Runs offline out of the box with `EXTRACTOR_BACKEND=rule_fallback`.

```bash
cd backend
uv sync --dev
uv run uvicorn app.main:app --reload
```

### 2. Frontend (`http://localhost:5173`)

Uses `npm` (Node.js 24 / npm 11 verified). Optionally copy `frontend/.env.example` to `frontend/.env` if your API runs at a different URL.

```bash
cd frontend
npm install
npm run dev
```

### 3. Tests, Linting & Production Build

```bash
# Backend checks
cd backend
uv run pytest && uv run ruff check

# ML dataset validation & checks
cd ml
uv run pytest && uv run ruff check

# Frontend type-check & production build
cd frontend
npm run build
```

## ML Track Summary

The extraction model track lives in [`ml/`](ml/README.md) and fine-tunes **`Qwen/Qwen2.5-1.5B-Instruct`** with LoRA on a Colab T4 GPU for structured requirement extraction and quote grounding.

Evaluation results on unseen client messages:

| Model Configuration            | Quote Verification | Status Accuracy |
| ------------------------------ | ------------------ | --------------- |
| Zero-Shot (`Qwen2.5-1.5B`)     | 25.0%              | 36.7%           |
| LoRA (20 examples, 15 epochs)  | **95.5%**          | **83.3%**       |

To run the fine-tuned adapter in the backend, follow the GPU workflow and `.env` setup in [ml/README.md](ml/README.md) (`EXTRACTOR_BACKEND=hf_lora`).

## Team

**Team Covenant** — BuildWithBold Hackathon, Galgotias University

- Vishnu
- Tanmay Tyagi
- Dakshita Singh
- Aditya Bora

## License

This project is licensed under the [MIT License](LICENSE).
