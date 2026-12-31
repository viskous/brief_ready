import argparse
from dataclasses import dataclass
from pathlib import Path

from src.dataset_schema import format_training_chat
from src.validate_dataset import load_and_validate_jsonl


@dataclass
class TrainConfig:
    base_model: str = "Qwen/Qwen2.5-1.5B-Instruct"
    train_file: Path = Path("data/train.jsonl")
    output_dir: Path = Path("checkpoints/briefready-lora")
    epochs: int = 15
    learning_rate: float = 2e-4
    batch_size: int = 2
    grad_accum: int = 1
    lora_r: int = 16
    lora_alpha: int = 32
    lora_dropout: float = 0.05
    use_4bit: bool = True


def prepare_sft_records(train_file: Path) -> list[dict]:
    """Validate training JSONL and convert examples to Qwen chat format."""
    examples, errors = load_and_validate_jsonl(train_file)
    if errors:
        joined = "\n".join(errors)
        raise ValueError(f"Training dataset has validation errors:\n{joined}")
    if not examples:
        raise ValueError(f"Training dataset '{train_file}' is empty.")
    return [format_training_chat(ex) for ex in examples]


def train_lora(config: TrainConfig) -> Path:
    """Fine-tune Qwen with LoRA on GPU (Colab/Kaggle T4) and save adapter weights."""
    records = prepare_sft_records(config.train_file)

    try:
        import torch
        from datasets import Dataset
        from peft import LoraConfig
        from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
        from trl import SFTConfig, SFTTrainer
    except ImportError as exc:
        raise RuntimeError(
            "ML training dependencies missing. Install with: pip install -e '.[train]'"
        ) from exc

    use_cuda = torch.cuda.is_available()
    quant_config = (
        BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_quant_type="nf4",
            bnb_4bit_compute_dtype=torch.float16,
            bnb_4bit_use_double_quant=True,
        )
        if (config.use_4bit and use_cuda)
        else None
    )

    tokenizer = AutoTokenizer.from_pretrained(config.base_model)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    model = AutoModelForCausalLM.from_pretrained(
        config.base_model,
        quantization_config=quant_config,
        torch_dtype=torch.float16 if use_cuda else torch.float32,
        device_map="auto" if use_cuda else None,
    )

    lora_config = LoraConfig(
        r=config.lora_r,
        lora_alpha=config.lora_alpha,
        lora_dropout=config.lora_dropout,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=[
            "q_proj",
            "k_proj",
            "v_proj",
            "o_proj",
            "gate_proj",
            "up_proj",
            "down_proj",
        ],
    )

    dataset = Dataset.from_list(records)
    config.output_dir.mkdir(parents=True, exist_ok=True)

    sft_config = SFTConfig(
        output_dir=str(config.output_dir),
        num_train_epochs=config.epochs,
        per_device_train_batch_size=config.batch_size,
        gradient_accumulation_steps=config.grad_accum,
        learning_rate=config.learning_rate,
        fp16=use_cuda,
        logging_steps=1,
        save_strategy="no",
        report_to="none",
    )

    trainer = SFTTrainer(
        model=model,
        args=sft_config,
        train_dataset=dataset,
        processing_class=tokenizer,
        peft_config=lora_config,
    )
    trainer.train()

    trainer.model.save_pretrained(str(config.output_dir))
    tokenizer.save_pretrained(str(config.output_dir))
    return config.output_dir


def main() -> int:
    parser = argparse.ArgumentParser(description="Fine-tune Qwen with LoRA for BriefReady.")
    parser.add_argument("--base-model", type=str, default="Qwen/Qwen2.5-1.5B-Instruct")
    parser.add_argument("--train-file", type=Path, default=Path("data/train.jsonl"))
    parser.add_argument("--output-dir", type=Path, default=Path("checkpoints/briefready-lora"))
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--learning-rate", type=float, default=2e-4)
    parser.add_argument("--no-4bit", action="store_true")
    args = parser.parse_args()

    cfg = TrainConfig(
        base_model=args.base_model,
        train_file=args.train_file,
        output_dir=args.output_dir,
        epochs=args.epochs,
        learning_rate=args.learning_rate,
        use_4bit=not args.no_4bit,
    )
    saved_to = train_lora(cfg)
    print(f"Saved LoRA adapter to: {saved_to}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
