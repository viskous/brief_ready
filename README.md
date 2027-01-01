# BriefReady

> **"Agree before you build."**

BriefReady turns vague client messages into verified, agreed, and versioned project briefs before work begins—catching missing details, unverified quotes, contradictions, and post-approval scope creep.

- **Live App (Vercel):** <https://brief-ready-one-zeta.vercel.app>
- **Live API (Render):** <https://brief-ready-3qjy.onrender.com>
- **Fine-Tuned LoRA Adapter (Hugging Face):** <https://huggingface.co/viskous/briefready-lora>

---

## What It Does

**Paste → Extract → Quote Check → Find Gaps → Focused Questions → Dated Brief Approval → Change Tracking**

1. **Paste** — Drop in a raw client message from email, Slack, or WhatsApp. Processed strictly in memory (**raw messages are never stored**).
2. **Extract** — Pulls structured requirements and explicit out-of-scope exclusions against a 6-point website checklist (`project_type`, `style`, `timeline`, `pages_features`, `content_assets`, `completion_criteria`).
3. **Quote Check** — Verifies every extracted quote against the original message and returns exact character spans (`start`, `end`, `matched_text`) for visual verification, flagging unmatched quotes for human review.
4. **Find Gaps & Contradictions** — Classifies each checklist item as `confirmed`, `unclear`, or `missing`, downgrades vague terms (e.g., *"modern"*, *"quickly"*), and flags conflicting statements (e.g., single-page vs. separate pages).
5. **Focused Questions** — Surfaces one targeted question per open decision (with manual copy-to-send) and merges client replies back into prior findings without losing confirmed items.
6. **Dated Brief Approval** — Saves only structured, approved briefs with a UTC timestamp and version number to SQLite (`briefready.db`).
7. **Change Tracking** — Compares follow-up client messages against any saved approved brief to surface `added_scope`, `modified_scope`, `added_exclusion`, and `removed_exclusion`.

---

## 3-Tier Extraction Fallback (`EXTRACTOR_BACKEND=remote_hf`)

Hosted free tiers like Render (512 MB RAM) cannot load PyTorch + a 1.5B parameter LLM in memory. To keep the deployed app running **24/7 with zero downtime** while still using the fine-tuned **Qwen2.5-1.5B LoRA** model whenever a GPU session is active, [`RemoteHFLoraExtractor`](backend/app/extractors/remote_hf.py) cascades automatically across three tiers:

```text
Incoming Client Message
        │
        ▼
[Tier 1] Colab T4 Qwen2.5-1.5B LoRA (REMOTE_HF_URL)
   │  Live GPU tunnel active → returns fine-tuned LoRA extraction (~2–3s)
   │  Blank, offline, or timed out
   ▼
[Tier 2] Cloud LLM OpenAI-Compatible API (CLOUD_LLM_URL + CLOUD_LLM_API_KEY)
   │  e.g. Google AI Studio (gemini-3.5-flash-lite) or Groq → (~1–2s, 24/7)
   │  Missing key, HTTP error, or rate limit
   ▼
[Tier 3] RuleFallbackExtractor (REMOTE_HF_FALLBACK_TO_RULE=true)
      Deterministic local extraction → zero-crash safety net
        │
        ▼
Exact Quote Verification + Gap & Contradiction Analysis (runs on all tiers)
```

- Every tier produces the exact same JSON schema and passes through BriefReady's deterministic **Quote Verifier**, **Gap Analyzer**, and **Contradiction Detector**.
- You can also run purely offline (`EXTRACTOR_BACKEND=rule_fallback`) or purely locally with PyTorch (`EXTRACTOR_BACKEND=hf_lora`).

---

## Repository Structure

```text
brief_ready/
├── backend/
│   ├── app/
│   │   ├── api/           # FastAPI routes (health, checklist, analyze, briefs, changes)
│   │   ├── core/          # Checklist definitions, quote verifier, gap & change logic
│   │   ├── db/            # SQLite schema & approved-brief repository
│   │   └── extractors/    # rule_fallback, hf_lora, and 3-tier remote_hf
│   └── tests/             # Pytest unit & API integration tests
├── frontend/              # React 19 + Vite + TypeScript + Tailwind CSS UI + floating console
├── ml/
│   ├── data/              # Training & evaluation JSONL datasets
│   ├── eval/              # Evaluation harness
│   ├── scripts/           # Qwen2.5-1.5B LoRA fine-tuning scripts
│   └── colab_serve.py     # Lightweight HTTP inference server for Google Colab T4
└── docs/
    └── api-contract.md    # Full REST API reference and schemas
```

---

## Local Installation (Step-by-Step)

### Prerequisites
- **Git**
- **Python 3.11+** and **[uv](https://docs.astral.sh/uv/)**
- **Node.js 20+** and **npm**

### 1. Clone the Repository

```bash
git clone https://github.com/viskous/brief_ready.git
cd brief_ready
```

### 2. Install & Run the Backend (`http://127.0.0.1:8000`)

```bash
cd backend
uv sync --dev
cp .env.example .env
```

Edit `backend/.env` depending on how you want extraction to run:
- **Offline (default, no downloads or API keys needed):** keep `EXTRACTOR_BACKEND=rule_fallback`.
- **3-Tier Hybrid (Colab Qwen LoRA → Cloud LLM → Rule Fallback):**
  ```env
  EXTRACTOR_BACKEND=remote_hf
  REMOTE_HF_URL=
  REMOTE_HF_TIMEOUT_SECONDS=30
  REMOTE_HF_FALLBACK_TO_RULE=true
  CLOUD_LLM_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
  CLOUD_LLM_API_KEY=your_google_ai_studio_key
  CLOUD_LLM_MODEL=gemini-3.5-flash-lite
  ```
- **Local PyTorch + LoRA (requires local GPU or ~6+ GB RAM):**
  ```bash
  uv sync --extra ml
  ```
  Then set `EXTRACTOR_BACKEND=hf_lora` and `HF_LORA_ADAPTER_PATH=viskous/briefready-lora` (or `../ml/checkpoints/briefready-lora`).

Start the FastAPI server:

```bash
uv run uvicorn app.main:app --reload
```

Interactive API docs are available at `http://127.0.0.1:8000/docs`.

### 3. Install & Run the Frontend (`http://localhost:5173`)

Open a second terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

*(Optionally create `frontend/.env` with `VITE_API_BASE_URL=http://localhost:8000/api/v1` if pointing at a non-default backend URL.)*

Open **<http://localhost:5173>** in your browser.

---

## Using Google Colab T4 GPU for Live Qwen LoRA Inference

Because free CPU hosting lacks GPU acceleration, you can serve your fine-tuned [`viskous/briefready-lora`](https://huggingface.co/viskous/briefready-lora) model on a **free Google Colab T4 GPU** and connect it to either your local backend or Render:

1. Open **<https://colab.research.google.com>** → **New notebook**.
2. Switch runtime to GPU: **Runtime → Change runtime type → `T4 GPU` → Save**.
3. Run **Cell 1** (clones repo, installs runtime libraries, and starts a free Cloudflare Quick Tunnel):
   ```python
   !git clone https://github.com/viskous/brief_ready.git || true
   %cd /content/brief_ready
   !git pull
   !pip install -q peft transformers accelerate
   !wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb && dpkg -i cloudflared-linux-amd64.deb
   !nohup cloudflared tunnel --url http://127.0.0.1:8000 > tunnel.log 2>&1 &
   !sleep 6 && grep -m 1 -o 'https://[-0-9a-z]*\.trycloudflare\.com' tunnel.log
   ```
4. Run **Cell 2** (downloads `Qwen/Qwen2.5-1.5B-Instruct` + `viskous/briefready-lora` and starts the GPU server):
   ```python
   !python3 -u ml/colab_serve.py --adapter viskous/briefready-lora --port 8000
   ```
   Wait ~30–40 seconds until it prints `BriefReady Colab Qwen LoRA server ready on http://127.0.0.1:8000`.
5. Copy the `.trycloudflare.com` URL printed in Cell 1 into **`REMOTE_HF_URL`** in `backend/.env` (locally) or **Render → Environment** (live).

When Colab is closed later, `RemoteHFLoraExtractor` automatically falls back to Tier 2 (Cloud LLM) and Tier 3 (Rule Fallback) with zero errors.

---

## Deploying Live for Free (Render + Vercel)

1. **Backend (Render Free Web Service):**
   - Root Directory: `backend`
   - Build Command: `pip install fastapi "uvicorn[standard]" pydantic pydantic-settings`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Environment Variables: `EXTRACTOR_BACKEND=remote_hf`, `CLOUD_LLM_URL`, `CLOUD_LLM_API_KEY`, `CLOUD_LLM_MODEL=gemini-3.5-flash-lite`, `REMOTE_HF_FALLBACK_TO_RULE=true`, optional `REMOTE_HF_URL`, and `CORS_ORIGINS=["https://your-vercel-domain.vercel.app"]`.
2. **Frontend (Vercel):**
   - Root Directory: `frontend` (Vite preset)
   - Environment Variable: `VITE_API_BASE_URL=https://your-render-service.onrender.com/api/v1`

---

## Tests, Linting & Production Build

```bash
# Backend unit & API tests + lint
cd backend
uv run pytest && uv run ruff check .

# ML validation & lint
cd ml
uv run pytest && uv run ruff check .

# Frontend TypeScript check & production bundle
cd frontend
npm run build
```

---

## ML Track Summary

The fine-tuning pipeline in [`ml/`](ml/README.md) adapts **`Qwen/Qwen2.5-1.5B-Instruct`** with LoRA for strict JSON requirement extraction and substring-grounded quotes:

| Model Configuration            | Quote Verification | Status Accuracy |
| ------------------------------ | ------------------ | --------------- |
| Zero-Shot (`Qwen2.5-1.5B`)     | 25.0%              | 36.7%           |
| LoRA (20 examples, 15 epochs)  | **95.5%**          | **83.3%**       |

See [ml/README.md](ml/README.md) for training and evaluation details.

## License

This project is licensed under the [MIT License](LICENSE).
