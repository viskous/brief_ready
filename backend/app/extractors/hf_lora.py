from collections.abc import Callable

from app.core.checklist import get_checklist
from app.extractors.base import BaseExtractor, parse_extractor_json
from app.schemas import ExtractedPoint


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
            "Extract only what is explicitly stated in the client message.\n"
            "Return valid JSON with shape "
            '{"points": [{"category": str, "status": "confirmed"|"unclear", '
            '"summary": str, "quote": str, "is_exclusion": bool}]}.\n'
            "Use exact substrings from the message for each quote. "
            "Do not invent missing details.\n\n"
            f"Valid categories:\n{categories}\n\n"
            f"Client message:\n{message}\n\nJSON:\n"
        )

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

    def _generate_raw(self, prompt: str) -> str:
        if self._generate_fn is not None:
            return self._generate_fn(prompt)

        self._load_model()
        import torch

        inputs = self._tokenizer(prompt, return_tensors="pt")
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
        prompt = self.build_prompt(message, project_type)
        raw_output = self._generate_raw(prompt)
        return parse_extractor_json(raw_output)
