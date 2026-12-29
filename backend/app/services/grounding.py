"""Evidence grounding validator and exact character-span locator.

Ensures every Confirmed/Unclear requirement quote maps verbatim to the
original client request — preventing hallucinated requirements from entering
the validated brief.
"""

from __future__ import annotations

import re
from typing import List, Optional, Tuple

from ..schemas import RequirementItem, RequirementStatus, SourceSpan, VagueTermFlag


def find_exact_span(raw_request: str, quote: str) -> Optional[SourceSpan]:
    """Locate a quote verbatim (exact match first, then case-insensitive)."""
    cleaned = (quote or "").strip()
    if not cleaned:
        return None

    idx = raw_request.find(cleaned)
    if idx != -1:
        end = idx + len(cleaned)
        return SourceSpan(start_char=idx, end_char=end, text=raw_request[idx:end])

    lower_raw = raw_request.lower()
    lower_q = cleaned.lower()
    idx = lower_raw.find(lower_q)
    if idx != -1:
        end = idx + len(cleaned)
        return SourceSpan(start_char=idx, end_char=end, text=raw_request[idx:end])

    # Try normalized whitespace regex match (still returns verbatim substring from raw_request)
    words = [re.escape(w) for w in cleaned.split()]
    if len(words) >= 2:
        pattern = r"\s+".join(words)
        match = re.search(pattern, raw_request, flags=re.IGNORECASE)
        if match:
            return SourceSpan(
                start_char=match.start(),
                end_char=match.end(),
                text=raw_request[match.start() : match.end()],
            )

    return None


def ground_requirements(
    raw_request: str, requirements: List[RequirementItem]
) -> List[RequirementItem]:
    """Verify every requirement's source_quote against raw_request.

    - Confirmed/Unclear items whose quote cannot be found verbatim are
      downgraded to UNCLEAR with `grounded=False` and an explicit warning so
      nothing unverified masquerades as client-confirmed evidence.
    """
    grounded_items: List[RequirementItem] = []

    for item in requirements:
        if item.ai_status == RequirementStatus.MISSING:
            item.source_quote = ""
            item.span = None
            item.grounded = True
            item.impact_note = ensure_cautious_wording(item.impact_note)
            grounded_items.append(item)
            continue

        span = find_exact_span(raw_request, item.source_quote)
        if span is not None:
            item.source_quote = span.text
            item.span = span
            item.grounded = True
        else:
            item.grounded = False
            item.span = None
            if item.ai_status == RequirementStatus.CONFIRMED:
                item.ai_status = RequirementStatus.UNCLEAR
            note = "Quoted evidence could not be matched verbatim in the original client request."
            item.uncertainty_reason = (
                f"{item.uncertainty_reason} {note}".strip()
                if item.uncertainty_reason
                else note
            )

        item.impact_note = ensure_cautious_wording(item.impact_note)
        grounded_items.append(item)

    return grounded_items


def ground_vague_terms(
    raw_request: str, flags: List[VagueTermFlag]
) -> List[VagueTermFlag]:
    valid: List[VagueTermFlag] = []
    for flag in flags:
        span = find_exact_span(raw_request, flag.source_quote) or find_exact_span(
            raw_request, flag.term
        )
        if span is not None:
            flag.start_char = span.start_char
            flag.end_char = span.end_char
            flag.source_quote = span.text
            flag.impact_note = ensure_cautious_wording(flag.impact_note)
            valid.append(flag)
    return valid


_CAUTIOUS_MARKERS = (
    "may ",
    "might ",
    "could ",
    "can ",
    "likely",
    "potential",
    "risk of",
    "uncertain",
)


def ensure_cautious_wording(text: str) -> str:
    """Keep impact notes appropriately cautious rather than making guarantees."""
    cleaned = (text or "").strip()
    if not cleaned:
        return "This gap may affect estimation accuracy or delivery sequencing."
    lower = cleaned.lower()
    if any(marker in lower for marker in _CAUTIOUS_MARKERS):
        return cleaned
    return f"May affect project clarity: {cleaned[0].lower() + cleaned[1:]}"


def split_sentences_with_offsets(raw_request: str) -> List[Tuple[int, int, str]]:
    """Split text into sentence/line clauses preserving exact character offsets."""
    results: List[Tuple[int, int, str]] = []
    # Split on newlines or sentence punctuation while retaining positions
    pattern = re.compile(r"[^.!?\n;]+(?:[.!?;]+|$)")
    for match in pattern.finditer(raw_request):
        segment = match.group(0)
        stripped = segment.strip()
        if not stripped:
            continue
        lead_ws = len(segment) - len(segment.lstrip())
        trail_ws = len(segment) - len(segment.rstrip())
        start = match.start() + lead_ws
        end = match.end() - trail_ws
        if end > start:
            results.append((start, end, raw_request[start:end]))
    return results
