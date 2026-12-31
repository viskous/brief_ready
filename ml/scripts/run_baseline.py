import argparse
import json
from collections.abc import Callable
from dataclasses import asdict
from pathlib import Path

from app.extractors.base import parse_extractor_json
from app.schemas import ExtractedPoint
from eval.evaluate import EvalReport, evaluate_predictions
from src.dataset_schema import SYSTEM_PROMPT, DatasetExample, build_user_prompt
from src.validate_dataset import load_and_validate_jsonl


def build_hf_generator(
    base_model: str,
    adapter_path: str = "",
    max_new_tokens: int = 512,
) -> Callable[[DatasetExample], str]:
    """Load Qwen base model (+ optional LoRA adapter) for Colab/Kaggle inference."""
    try:
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer
    except ImportError as exc:
        raise RuntimeError(
            "Training/inference dependencies missing. Install with: pip install -e '.[train]'"
        ) from exc

    tokenizer = AutoTokenizer.from_pretrained(base_model)
    dtype = torch.float16 if torch.cuda.is_available() else torch.float32
    model = AutoModelForCausalLM.from_pretrained(
        base_model,
        torch_dtype=dtype,
        device_map="auto" if torch.cuda.is_available() else None,
    )

    if adapter_path.strip():
        from peft import PeftModel

        model = PeftModel.from_pretrained(model, adapter_path.strip())

    model.eval()

    def _generate(example: DatasetExample) -> str:
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": build_user_prompt(example.message, example.project_type)},
        ]
        if hasattr(tokenizer, "apply_chat_template") and tokenizer.chat_template:
            prompt_text = tokenizer.apply_chat_template(
                messages,
                tokenize=False,
                add_generation_prompt=True,
            )
        else:
            prompt_text = f"{SYSTEM_PROMPT}\n\n{messages[1]['content']}\n\n"

        inputs = tokenizer(prompt_text, return_tensors="pt")
        inputs = {k: v.to(model.device) for k, v in inputs.items()}
        with torch.no_grad():
            output_ids = model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                do_sample=False,
            )
        prompt_len = inputs["input_ids"].shape[1]
        return tokenizer.decode(output_ids[0][prompt_len:], skip_special_tokens=True)

    return _generate


def run_inference_on_dataset(
    examples: list[DatasetExample],
    generate_fn: Callable[[DatasetExample], str],
    output_path: Path | None = None,
) -> tuple[dict[str, list[ExtractedPoint]], EvalReport]:
    """Run generation + JSON parsing on a dataset and return predictions & metrics."""
    predictions: dict[str, list[ExtractedPoint]] = {}
    lines: list[str] = []

    for ex in examples:
        raw_output = generate_fn(ex)
        points = parse_extractor_json(raw_output)
        predictions[ex.id] = points
        lines.append(
            json.dumps(
                {
                    "id": ex.id,
                    "raw_output": raw_output,
                    "points": [p.model_dump(mode="json") for p in points],
                },
                ensure_ascii=False,
            )
        )

    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text("\n".join(lines) + "\n", encoding="utf-8")

    report = evaluate_predictions(examples, predictions)
    return predictions, report


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Qwen baseline or LoRA eval on a dataset.")
    parser.add_argument("--dataset", type=Path, default=Path("data/eval_unseen.jsonl"))
    parser.add_argument("--base-model", type=str, default="Qwen/Qwen2.5-1.5B-Instruct")
    parser.add_argument("--adapter-path", type=str, default="")
    parser.add_argument("--output", type=Path, default=Path("outputs/baseline_preds.jsonl"))
    parser.add_argument("--max-new-tokens", type=int, default=512)
    args = parser.parse_args()

    examples, errors = load_and_validate_jsonl(args.dataset)
    if errors:
        print(f"Dataset validation failed with {len(errors)} error(s).")
        return 1

    generate_fn = build_hf_generator(
        base_model=args.base_model,
        adapter_path=args.adapter_path,
        max_new_tokens=args.max_new_tokens,
    )
    _, report = run_inference_on_dataset(examples, generate_fn, output_path=args.output)
    print(json.dumps(asdict(report), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
