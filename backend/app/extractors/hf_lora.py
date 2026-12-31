from collections.abc import Callable

from app.core.checklist import get_checklist
from app.extractors.base import BaseExtractor, parse_extractor_json
from app.schemas import ExtractedPoint

SYSTEM_PROMPT = (
    "You are BriefReady's requirement extractor. "
    "Extract only what is explicitly stated in the client message. "
    "Every quote must be an exact substring from the message. "
    "Do not invent missing details."
)


class HFLoraExtractor(BaseExtractor):
    """Extractor backed by a HuggingFace causal LM and optional PEFT LoRA adapter."""

    backend_name = "hf_lora"

    def __init__(
        self,
        base_model: str,
        adapter_path: str = "",
        generate_fn: Callable[[str], str] | None = None,
    ) -> None:
        self.base_model = base_model
        self.adapter_path = adapter_path.strip()
        self.processing_location = f"local_hf_model:{base_model}"
        self._generate_fn = generate_fn
        self._tokenizer = None
        self._model = None

    def build_prompt(self, message: str, project_type: str = "website") -> str:
        checklist = get_checklist(project_type)
        categories = "\n".join(f"- {item.id}: {item.description}" for item in checklist)
        return (
            'Return valid JSON with shape {"points": [{"category": str, '
            '"status": "confirmed"|"unclear", "summary": str, '
            '"quote": str, "is_exclusion": bool}]}.\n\n'
            f"Valid categories:\n{categories}\n\n"
            f"Client message:\n{message}"
        )

    def build_messages(self, message: str, project_type: str = "website") -> list[dict[str, str]]:
        return [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": self.build_prompt(message, project_type)},
        ]

    def _load_model(self) -> None:
        if self._model is not None and self._tokenizer is not None:
            return
        try:
            import torch
            from transformers import AutoModelForCausalLM, AutoTokenizer
        except ImportError as exc:
            raise RuntimeError(
                "ML dependencies are not installed. Run: uv sync --extra ml"
            ) from exc

        tokenizer = AutoTokenizer.from_pretrained(self.base_model)
        dtype = torch.float16 if torch.cuda.is_available() else torch.float32
        model = AutoModelForCausalLM.from_pretrained(
            self.base_model,
            torch_dtype=dtype,
            device_map="auto" if torch.cuda.is_available() else None,
        )

        if self.adapter_path:
            try:
                from peft import PeftModel
            except ImportError as exc:
                raise RuntimeError(
                    "PEFT is required to load a LoRA adapter. Run: uv sync --extra ml"
                ) from exc
            model = PeftModel.from_pretrained(model, self.adapter_path)

        model.eval()
        self._tokenizer = tokenizer
        self._model = model

    def _generate_raw(self, message: str, project_type: str) -> str:
        prompt = self.build_prompt(message, project_type)
        if self._generate_fn is not None:
            return self._generate_fn(prompt)

        self._load_model()
        import torch

        messages = self.build_messages(message, project_type)
        if hasattr(self._tokenizer, "apply_chat_template") and self._tokenizer.chat_template:
            prompt_text = self._tokenizer.apply_chat_template(
                messages,
                tokenize=False,
                add_generation_prompt=True,
            )
        else:
            prompt_text = f"{SYSTEM_PROMPT}\n\n{prompt}\n\n"

        inputs = self._tokenizer(prompt_text, return_tensors="pt")
        inputs = {k: v.to(self._model.device) for k, v in inputs.items()}
        with torch.no_grad():
            output_ids = self._model.generate(
                **inputs,
                max_new_tokens=512,
                do_sample=False,
            )
        prompt_len = inputs["input_ids"].shape[1]
        generated_ids = output_ids[0][prompt_len:]
        return self._tokenizer.decode(generated_ids, skip_special_tokens=True)

    def extract(self, message: str, project_type: str = "website") -> list[ExtractedPoint]:
        raw_output = self._generate_raw(message, project_type)
        return parse_extractor_json(raw_output)
