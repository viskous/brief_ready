from dataclasses import dataclass

from app.schemas import QuoteSpan


@dataclass(frozen=True)
class QuoteVerificationResult:
    verified: bool
    span: QuoteSpan | None


def _normalize_with_offsets(text: str) -> tuple[str, list[int]]:
    """Collapse whitespace and casefold while preserving each char's original index."""
    norm_chars: list[str] = []
    orig_indices: list[int] = []
    prev_space = True

    for idx, ch in enumerate(text):
        if ch.isspace():
            if not prev_space:
                norm_chars.append(" ")
                orig_indices.append(idx)
                prev_space = True
            continue

        prev_space = False
        for folded in ch.casefold():
            norm_chars.append(folded)
            orig_indices.append(idx)

    if norm_chars and norm_chars[-1] == " ":
        norm_chars.pop()
        orig_indices.pop()

    return "".join(norm_chars), orig_indices


def verify_quote(message: str, quote: str) -> QuoteVerificationResult:
    """Verify a quote against the raw message and return exact character offsets."""
    cleaned_quote = quote.strip()
    if not message or not cleaned_quote:
        return QuoteVerificationResult(verified=False, span=None)

    exact_idx = message.find(cleaned_quote)
    if exact_idx != -1:
        end_idx = exact_idx + len(cleaned_quote)
        return QuoteVerificationResult(
            verified=True,
            span=QuoteSpan(
                start=exact_idx,
                end=end_idx,
                matched_text=message[exact_idx:end_idx],
            ),
        )

    norm_message, orig_indices = _normalize_with_offsets(message)
    norm_quote = " ".join(cleaned_quote.split()).casefold()
    if not norm_quote:
        return QuoteVerificationResult(verified=False, span=None)

    norm_idx = norm_message.find(norm_quote)
    if norm_idx == -1:
        return QuoteVerificationResult(verified=False, span=None)

    orig_start = orig_indices[norm_idx]
    orig_end = orig_indices[norm_idx + len(norm_quote) - 1] + 1
    return QuoteVerificationResult(
        verified=True,
        span=QuoteSpan(
            start=orig_start,
            end=orig_end,
            matched_text=message[orig_start:orig_end],
        ),
    )
