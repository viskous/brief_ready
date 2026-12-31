import json

from pydantic import BaseModel, Field

from app.core.checklist import get_checklist
from app.schemas import ExtractedPoint, FindingStatus


class DatasetExample(BaseModel):
    id: str = Field(min_length=1)
    message: str = Field(min_length=1)
    project_type: str = "website"
    points: list[ExtractedPoint] = Field(default_factory=list)
    expected_statuses: dict[str, FindingStatus] | None = None
    notes: str = ""


SYSTEM_PROMPT = (
    "You are BriefReady's requirement extractor. "
    "Extract only what is explicitly stated in the client message. "
    "Every quote must be an exact substring from the message. "
    "Do not invent missing details."
)


def build_user_prompt(message: str, project_type: str = "website") -> str:
    checklist = get_checklist(project_type)
    categories = "\n".join(f"- {item.id}: {item.description}" for item in checklist)
    return (
        'Return valid JSON with shape {"points": [{"category": str, '
        '"status": "confirmed"|"unclear", "summary": str, '
        '"quote": str, "is_exclusion": bool}]}.\n\n'
        f"Valid categories:\n{categories}\n\n"
        f"Client message:\n{message}"
    )


def format_training_chat(example: DatasetExample) -> dict:
    """Format one labeled example into chat messages for Qwen SFT training."""
    target_payload = {
        "points": [p.model_dump(mode="json") for p in example.points],
    }
    return {
        "id": example.id,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": build_user_prompt(example.message, example.project_type),
            },
            {
                "role": "assistant",
                "content": json.dumps(target_payload, ensure_ascii=False),
            },
        ],
    }
