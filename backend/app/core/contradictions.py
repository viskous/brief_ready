import re
from dataclasses import dataclass

from app.schemas import Contradiction


@dataclass(frozen=True)
class ConflictRule:
    topic: str
    message: str
    side_a: tuple[str, ...]
    side_b: tuple[str, ...]


CONFLICT_RULES: tuple[ConflictRule, ...] = (
    ConflictRule(
        topic="Page Structure",
        message="Message mentions both a single-page site and multiple separate pages.",
        side_a=(r"\bone[- ]page\b", r"\bsingle[- ]page\b"),
        side_b=(r"\bseparate pages\b", r"\bmultiple pages\b", r"\bmulti[- ]page\b"),
    ),
    ConflictRule(
        topic="Authentication Scope",
        message="Message both excludes login/accounts and asks for user-account features.",
        side_a=(r"\bno login\b", r"\bwithout login\b", r"\bno accounts?\b"),
        side_b=(
            r"\buser login\b",
            r"\bcustomer portal\b",
            r"\bmember dashboard\b",
            r"\bsign[- ]in\b",
        ),
    ),
    ConflictRule(
        topic="Site Complexity",
        message="Message describes both a simple static site and e-commerce/checkout features.",
        side_a=(r"\bstatic site\b", r"\bsimple brochure\b"),
        side_b=(r"\be-?commerce\b", r"\bshopping cart\b", r"\bonline checkout\b"),
    ),
)


def _find_first_match(text: str, patterns: tuple[str, ...]) -> str | None:
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            return match.group(0)
    return None


def detect_contradictions(message: str) -> list[Contradiction]:
    """Scan a client message for mutually conflicting requirements."""
    if not message.strip():
        return []

    found: list[Contradiction] = []
    for rule in CONFLICT_RULES:
        quote_a = _find_first_match(message, rule.side_a)
        quote_b = _find_first_match(message, rule.side_b)
        if quote_a and quote_b:
            found.append(
                Contradiction(
                    topic=rule.topic,
                    message=rule.message,
                    quotes=[quote_a, quote_b],
                )
            )
    return found
