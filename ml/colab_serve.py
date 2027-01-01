"""Lightweight GPU inference HTTP server for Google Colab T4.

Run inside Google Colab (after cloning the repo):
    python3 -u ml/colab_serve.py --adapter viskous/briefready-lora --port 8000
"""

from __future__ import annotations

import argparse
import hmac
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer

DEFAULT_BASE_MODEL = "Qwen/Qwen2.5-1.5B-Instruct"
DEFAULT_ADAPTER = "viskous/briefready-lora"


class QwenLoraRunner:
    """Thread-safe wrapper around Qwen2.5-1.5B-Instruct + LoRA adapter."""

    def __init__(self, base_model: str, adapter: str) -> None:
        self._lock = threading.Lock()
        dtype = torch.float16 if torch.cuda.is_available() else torch.float32
        self.tokenizer = AutoTokenizer.from_pretrained(base_model)
        base = AutoModelForCausalLM.from_pretrained(
            base_model,
            torch_dtype=dtype,
            device_map="auto" if torch.cuda.is_available() else None,
        )
        self.model = PeftModel.from_pretrained(base, adapter) if adapter else base
        self.model.eval()

    def generate(self, messages: list[dict[str, str]], max_new_tokens: int = 384) -> str:
        if hasattr(self.tokenizer, "apply_chat_template") and self.tokenizer.chat_template:
            prompt_text = self.tokenizer.apply_chat_template(
                messages,
                tokenize=False,
                add_generation_prompt=True,
            )
        else:
            prompt_text = "\n\n".join(str(m.get("content", "")) for m in messages)

        inputs = self.tokenizer(prompt_text, return_tensors="pt").to(self.model.device)
        with self._lock, torch.no_grad():
            output_ids = self.model.generate(
                **inputs,
                max_new_tokens=max(64, min(max_new_tokens, 768)),
                do_sample=False,
            )
        prompt_len = inputs["input_ids"].shape[1]
        generated_ids = output_ids[0][prompt_len:]
        return self.tokenizer.decode(generated_ids, skip_special_tokens=True)


def make_handler(runner: QwenLoraRunner, expected_token: str) -> type[BaseHTTPRequestHandler]:
    class InferenceHandler(BaseHTTPRequestHandler):
        def _send_json(self, status: int, payload: dict[str, object]) -> None:
            body = json.dumps(payload).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self) -> None:
            self._send_json(200, {"status": "ok", "model": DEFAULT_BASE_MODEL})

        def do_POST(self) -> None:
            if expected_token:
                auth_header = self.headers.get("Authorization", "")
                provided = auth_header.removeprefix("Bearer ").strip()
                if not hmac.compare_digest(provided, expected_token):
                    self._send_json(401, {"detail": "Unauthorized"})
                    return

            try:
                content_length = int(self.headers.get("Content-Length", "0"))
                raw_body = self.rfile.read(content_length).decode("utf-8")
                payload = json.loads(raw_body)
            except (ValueError, json.JSONDecodeError):
                self._send_json(400, {"detail": "Invalid JSON body"})
                return

            messages = payload.get("messages") if isinstance(payload, dict) else None
            if not isinstance(messages, list) or not messages:
                self._send_json(400, {"detail": "'messages' must be a non-empty list"})
                return

            max_new_tokens = int(payload.get("max_new_tokens", 384))
            raw_output = runner.generate(messages, max_new_tokens=max_new_tokens)
            self._send_json(200, {"raw_output": raw_output})

        def log_message(self, format: str, *args: object) -> None:
            print(f"[colab_serve] {self.address_string()} - {format % args}")

    return InferenceHandler


def main() -> None:
    parser = argparse.ArgumentParser(description="Serve BriefReady Qwen LoRA on Colab.")
    parser.add_argument("--base-model", default=DEFAULT_BASE_MODEL)
    parser.add_argument("--adapter", default=DEFAULT_ADAPTER)
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()

    print(f"Loading {args.base_model} + adapter '{args.adapter}'...")
    runner = QwenLoraRunner(args.base_model, args.adapter)
    expected_token = os.environ.get("REMOTE_HF_TOKEN", "").strip()
    server = ThreadingHTTPServer(("0.0.0.0", args.port), make_handler(runner, expected_token))
    print(f"BriefReady Colab Qwen LoRA server ready on http://127.0.0.1:{args.port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
