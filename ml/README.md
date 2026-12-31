# ML Track (Extraction Model & Evaluation)

Training data, evaluation harness, and Qwen LoRA fine-tuning for BriefReady.

## 1. Validate Datasets & Run Local Checks (CPU)

From `ml/` in Git Bash:

```bash
uv sync --dev
uv run pytest
uv run ruff check .
```

## 2. Google Colab / Kaggle T4 GPU Workflow

Clone the repo inside Colab/Kaggle, then install the GPU training stack:

```bash
pip install -e "./ml[train]"
```

Run the **zero-shot baseline** before fine-tuning:

```bash
cd ml
PYTHONPATH=../backend python -m scripts.run_baseline \
  --dataset data/eval_unseen.jsonl \
  --output outputs/baseline_preds.jsonl
```

Fine-tune **Qwen2.5-1.5B-Instruct** with LoRA:

```bash
PYTHONPATH=../backend python -m scripts.train_lora \
  --train-file data/train.jsonl \
  --output-dir checkpoints/briefready-lora
```

Evaluate the **fine-tuned adapter** on the same unseen messages:

```bash
PYTHONPATH=../backend python -m scripts.run_baseline \
  --dataset data/eval_unseen.jsonl \
  --adapter-path checkpoints/briefready-lora \
  --output outputs/lora_preds.jsonl
```

## 3. Connect the Trained Adapter to the Backend

Copy `checkpoints/briefready-lora` locally and set in `backend/.env`:

```env
EXTRACTOR_BACKEND=hf_lora
HF_BASE_MODEL=Qwen/Qwen2.5-1.5B-Instruct
HF_LORA_ADAPTER_PATH=../ml/checkpoints/briefready-lora
```
