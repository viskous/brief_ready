import re

from app.extractors.base import BaseExtractor
from app.schemas import ExtractedPoint, FindingStatus


class RuleFallbackExtractor(BaseExtractor):
    """Deterministic fallback extractor for offline development and CI tests."""

    backend_name = "rule_fallback"
    processing_location = "local_in_memory_rules"

    def extract(self, message: str, project_type: str = "website") -> list[ExtractedPoint]:
        points: list[ExtractedPoint] = []

        project_match = re.search(
            r"\b(landing page|portfolio|e-?commerce(?: store)?|web app|website|site)\b",
            message,
            flags=re.IGNORECASE,
        )
        if project_match:
            points.append(
                ExtractedPoint(
                    category="project_type",
                    status=FindingStatus.CONFIRMED,
                    summary=project_match.group(0),
                    quote=project_match.group(0),
                )
            )

        vague_style = re.search(
            r"\b(modern|clean|minimal|sleek|nice|cool|professional)\b",
            message,
            flags=re.IGNORECASE,
        )
        if vague_style:
            points.append(
                ExtractedPoint(
                    category="style",
                    status=FindingStatus.UNCLEAR,
                    summary=f"Requested '{vague_style.group(0)}' style without references",
                    quote=vague_style.group(0),
                )
            )

        vague_time = re.search(
            r"\b(quickly|quick|asap|soon|fast|urgent|rush)\b",
            message,
            flags=re.IGNORECASE,
        )
        if vague_time:
            points.append(
                ExtractedPoint(
                    category="timeline",
                    status=FindingStatus.UNCLEAR,
                    summary=f"Vague timeline ('{vague_time.group(0)}')",
                    quote=vague_time.group(0),
                )
            )

        exclusion_match = re.search(
            r"\bno (?:login|accounts?|sign[- ]in)(?: needed| required)?\b",
            message,
            flags=re.IGNORECASE,
        )
        if exclusion_match:
            points.append(
                ExtractedPoint(
                    category="pages_features",
                    status=FindingStatus.CONFIRMED,
                    summary=f"Out of scope: {exclusion_match.group(0)}",
                    quote=exclusion_match.group(0),
                    is_exclusion=True,
                )
            )

        return points
