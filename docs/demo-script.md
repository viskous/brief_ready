# BriefReady — 3-Minute Live Demo Script

**Team Covenant** · BuildWithBold Hackathon (Galgotias University)  
**Presenters:** Vishnu, Tanmay Tyagi, Dakshita Singh, Aditya Bora  
**Tagline:** *"Agree before you build."*

---

## Pre-Demo Setup (Before Calling Judges Over)

- Backend running at `http://127.0.0.1:8000` (`cd backend && uv run uvicorn app.main:app --reload`)
- Frontend open at `http://localhost:5173` (`cd frontend && npm run dev`)
- Verify the top-right status pill shows green (active extractor + **No raw storage**)
- Keep the ML Benchmark slide/tab ready as the final visual

---

## Timed Walkthrough (3:00 Total)

### 1. Hook — One Sentence, Five Open Questions *(0:00 – 0:20 · 20s)*

- **Say:**  
  *"Every freelancer and agency knows this message: **'Build a modern website quickly.'** It looks simple—but it hides five open decisions that turn into endless revisions and scope creep. BriefReady helps teams agree before they build."*
- **Action:**  
  On **Stage 1 (Paste)**, click the **Vague request** sample chip (`"Build a modern website quickly."`) and point briefly at the **Privacy by design** banner (*raw client messages are not stored*).

---

### 2. Paste & Check — Quote Verification, Statuses & Exclusions *(0:20 – 1:00 · 40s)*

- **Action:**  
  1. Append ` No login needed.` (or click **Bakery website + exclusion**), then click **Analyze Message**.
  2. On **Stage 2 (Check)**, hover/click a highlighted phrase in **Original Client Message** to show the exact `quote_span` character offsets (`[start..end]`).
  3. Point to the **Readiness View** bar (`Confirmed` / `Unclear` / `Missing` / `Open Decisions`).
  4. Scroll to the **Out of Scope / Exclusions** card (`No login needed`) with its **Quote Verified** badge.
- **Say:**  
  *"Every claim is tied back to an exact substring in the client's message using `quote_span`. If a quote can't be verified, BriefReady flags it for review instead of hallucinating. Notice vague words like 'modern' and 'quickly' are downgraded to **Unclear**, missing items are **Missing**, and exclusions like 'No login needed' are separated out so scope stays bounded."*

---

### 3. Contradiction Catch *(1:00 – 1:30 · 30s)*

- **Action:**  
  1. Click **Back to Paste**.
  2. Click the **Conflicting page structure** sample chip:  
     `"I want a one page site with separate pages for About, Menu, and Contact."`
  3. Click **Analyze Message**.
  4. Highlight the soft-rose **Contradiction Detected** banner showing **Page Structure** and both conflicting quotes (`"one page site"` vs. `"separate pages"`).
- **Say:**  
  *"Clients often contradict themselves in the same sentence. BriefReady catches conflicting requirements—like asking for a one-page site with separate pages—and puts both quotes side-by-side before kickoff."*

---

### 4. Focused Questions & Client Reply *(1:30 – 2:10 · 40s)*

- **Action:**  
  1. Click **Ask Focused Questions** to move to **Stage 3 (Ask)**.
  2. Point out that there is **one concise question per Unclear/Missing item**.
  3. Click **Copy Questions** (show the `Copied to Clipboard` feedback).
  4. In **Paste Client Reply**, paste a client response (or click **Insert sample reply**):  
     `"We need a portfolio website with clean examples, live soon. No login needed."`
  5. Click **Incorporate Client Reply** (`POST /api/v1/analyze/incorporate`) and show the merge notice + updated **Readiness** counts.
- **Say:**  
  *"Instead of sending a 20-question form, BriefReady drafts one focused question per open gap. You copy and send it manually—it never auto-messages your client. When they reply, paste it in and BriefReady merges the new answers while protecting anything already confirmed."*

---

### 5. Approve Brief & Track Scope Changes *(2:10 – 2:40 · 30s)*

- **Action:**  
  1. Click **Continue to Approve Brief** (**Stage 4 — Agree**).
  2. Enter Project Title (e.g., `Sunrise Bakery Website`) and Client Name, then click **Approve & Save Brief** (`POST /api/v1/briefs`).
  3. Inside **Saved Briefs**, point to the `v1` badge and UTC approval timestamp—and note that only structured items are persisted in SQLite, **never the raw message**.
  4. In **Check Changes Against v1**, paste a follow-up request:  
     `"Actually we need an e-commerce store launched ASAP and a user login portal."`
  5. Click **Analyze & Check Changes** (`POST /api/v1/briefs/{id}/check-changes`) and point to the color-coded scope diff (`modified_scope`, `added_scope`, `added_exclusion` / `removed_exclusion`).
- **Say:**  
  *"Once approved, we lock in a dated, versioned brief—only structured decisions hit SQLite, never raw messages. Weeks later, if the client sends a new request, Check Changes instantly flags scope creep against v1."*

---

### 6. ML Benchmark Slide *(2:40 – 3:00 · 20s)*

- **Action:**  
  Show the evaluation comparison from our Colab T4 GPU run (`ml/README.md`).

| Model Configuration            | Quote Verification | Status Accuracy |
| ------------------------------ | ------------------ | --------------- |
| Zero-Shot (`Qwen2.5-1.5B-Instruct`) | 25.0%         | 36.7%           |
| LoRA Fine-Tuned (20 examples, 15 epochs) | **95.5%** | **83.3%**  |

- **Say:**  
  *"Under the hood, we fine-tuned Qwen2.5-1.5B-Instruct with LoRA on a Colab T4 GPU. Compared to zero-shot, quote verification jumped from **25% to 95.5%**, and status accuracy rose from **36.7% to 83.3%**—and we've now doubled our training set to 40 quote-verified examples targeting standalone exclusions, vague 2-word phrases, and contradictions."*

---

## Q&A Cheat Sheet (If Judges Ask)

- **Why no auto-sending?** Keeps humans in control of client communication and preserves trust.
- **How do you prevent LLM hallucinations?** Deterministic quote verification (`backend/app/core/quote_verifier.py`) checks every quote against the original text; anything unverified is flagged `needs_review: true` and downgraded from `confirmed`.
- **Where are raw messages stored?** Nowhere. Analysis runs statelessly in memory (`raw_message_stored: false`). Only approved briefs go into SQLite.
- **Can it run offline without a GPU?** Yes—`EXTRACTOR_BACKEND=rule_fallback` works completely offline; switching to `hf_lora` plugs in the trained Qwen LoRA adapter with zero API changes.
