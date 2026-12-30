"""Deterministic evidence-backed fallback analyzer.

Used whenever LLM API keys are not configured or an upstream model call fails.
Strictly guarantees:
- Every Confirmed/Unclear item carries an exact verbatim substring quote
- Zero hallucinated requirements beyond what the client actually wrote
- Cautious wording on all impact notes ("may affect", "could delay", etc.)
- Non-redundant prioritized clarification questions
"""

from __future__ import annotations

import re
from typing import Dict, List, Optional, Set, Tuple

from ..schemas import (
    ClarificationQuestion,
    DeliverableItem,
    EditableBrief,
    QuestionPriority,
    RequirementCategory,
    RequirementItem,
    RequirementStatus,
    RiskAlert,
    RiskKind,
    RiskSeverity,
    VagueTermFlag,
)
from .grounding import (
    ensure_cautious_wording,
    find_exact_span,
    split_sentences_with_offsets,
)

# Subjective / ambiguous terms with concrete explanations & clarifications
_VAGUE_TERM_RULES: List[Tuple[str, str, str, str]] = [
    (
        "modern",
        "Subjective visual standard with no reference examples or design system cited.",
        "May lead to misaligned visual direction and additional design revision cycles.",
        "Can you share 2–3 reference sites or apps that represent what 'modern' means to your team?",
    ),
    (
        "premium",
        "Subjective quality/positioning term without defined typography, imagery, or polish criteria.",
        "Could expand design, copywriting, and motion scope beyond initial estimates.",
        "Which visual, content, or interaction cues define a 'premium' experience for your audience?",
    ),
    (
        "simple",
        "Relative complexity term that can mean anything from a single static page to a streamlined SaaS workflow.",
        "May mask underlying workflow steps or edge cases and affect delivery effort.",
        "Which core user flows must stay in v1 for the product to feel 'simple', and what can be deferred?",
    ),
    (
        "asap",
        "Urgency expression without a concrete calendar deadline or launch driver.",
        "Could create scheduling pressure and affect quality assurance or staffing decisions.",
        "What is the exact target launch date, and is there a hard external event driving it?",
    ),
    (
        "urgent",
        "Signals time sensitivity without specifying a concrete date or priority trade-off.",
        "May require phasing scope or allocating additional resources to meet expectations.",
        "Which date is the true deadline, and what features can ship in a phase 2 release if needed?",
    ),
    (
        "clean",
        "Aesthetic preference that varies widely across stakeholders and industries.",
        "May trigger subjective feedback loops during UI sign-off.",
        "Do you have existing brand guidelines or visual references that illustrate a 'clean' layout?",
    ),
    (
        "sleek",
        "Subjective design adjective lacking concrete layout or component references.",
        "Could require extra design exploration rounds before engineering starts.",
        "Are there specific competitor sites or UI kits that match the 'sleek' look you want?",
    ),
    (
        "minimal",
        "Can refer either to visual whitespace or reduced functional scope.",
        "May cause confusion between stripped-down UI and stripped-down feature scope.",
        "Does 'minimal' refer to the visual aesthetic, the v1 feature set, or both?",
    ),
    (
        "scalable",
        "Open-ended engineering requirement without user concurrency or data growth targets.",
        "Could significantly alter infrastructure architecture and hosting costs.",
        "What expected user count and traffic volume should the system comfortably handle in year one?",
    ),
    (
        "affordable",
        "Relative cost phrasing with no numerical budget range or cap.",
        "May result in proposing architecture or scope outside your realistic investment range.",
        "What is your target budget range or hard ceiling for the initial MVP phase?",
    ),
    (
        "user-friendly",
        "Broad usability goal without defining target user skill levels or key usability benchmarks.",
        "May leave onboarding and accessibility requirements open to interpretation.",
        "Who are the primary users, and are there specific accessibility or onboarding needs to support?",
    ),
    (
        "soon",
        "Indefinite timeframe that cannot be translated into a reliable sprint schedule.",
        "Could delay resource booking and milestone alignment.",
        "When do you ideally need the first usable version live (exact week or month)?",
    ),
    (
        "fast",
        "Ambiguous performance or delivery-speed expectation.",
        "Could affect either frontend performance optimization work or release timeline.",
        "Does 'fast' refer to delivery schedule, page-load performance targets, or both?",
    ),
    (
        "flexible",
        "Implies configurability without specifying which rules or fields must be editable.",
        "Might increase admin panel and data-model complexity.",
        "Which exact settings, workflows, or content blocks must your team edit without a developer?",
    ),
    (
        "clunky",
        "Subjective UX complaint without specifying which interactions, layouts, or steps feel slow or awkward.",
        "May lead to misaligned UX expectations during design review.",
        "Which specific user flows or UI patterns do you want to avoid so the experience feels smooth?",
    ),
]

_CONCRETE_DATE_RE = re.compile(
    r"\b(\d+\s*(?:day|days|week|weeks|month|months)|"
    r"jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|"
    r"aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|"
    r"q[1-4]\s*20\d{2}|20\d{2}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{2,4})\b",
    re.IGNORECASE,
)

_BUDGET_NUM_RE = re.compile(
    r"(?:[\$€£₹]\s*\d[\d,]*(?:\.\d+)?(?:\s*[kKmM])?|"
    r"\b\d[\d,]*(?:\.\d+)?\s*(?:k|usd|eur|gbp|inr|dollars)\b)",
    re.IGNORECASE,
)

_WEEK_COUNT_RE = re.compile(r"\b(\d+)\s*(?:week|weeks|wk|wks)\b", re.IGNORECASE)
_MONTH_COUNT_RE = re.compile(r"\b(\d+)\s*(?:month|months|mo)\b", re.IGNORECASE)


def _derive_title(raw_request: str, provided_title: Optional[str]) -> str:
    if provided_title and provided_title.strip():
        return provided_title.strip()[:120]
    first_line = raw_request.strip().splitlines()[0].strip()
    cleaned = re.sub(
        r"^(?:(?:hi|hello|hey)(?:\s+team|\s+all|\s+everyone)?[,!\s]*)?"
        r"(?:dear\s+team[,!\s]*)?"
        r"(?:we\s+need|i\s+need|we(?:'re|\s+are)\s+looking\s+for|looking\s+for|we\s+want\s+to\s+build)\s+"
        r"(?:a|an|the)?\s*",
        "",
        first_line,
        flags=re.IGNORECASE,
    )
    words = [w.rstrip(".,;:") for w in cleaned.split() if w.strip()]
    trailing_stop = {"and", "or", "the", "a", "an", "of", "for", "with", "to", "in", "on"}
    selected = words[:6]
    while len(selected) > 2 and selected[-1].lower() in trailing_stop:
        selected.pop()
    if not selected:
        return "Untitled Client Brief"
    title = " ".join(selected)
    return title[0].upper() + title[1:]


def _detect_vague_terms(raw_request: str) -> List[VagueTermFlag]:
    flags: List[VagueTermFlag] = []
    seen_terms: Set[str] = set()
    clauses = split_sentences_with_offsets(raw_request)

    for term, reason, impact, clarification in _VAGUE_TERM_RULES:
        pattern = re.compile(rf"\b{re.escape(term)}\b", re.IGNORECASE)
        match = pattern.search(raw_request)
        if not match or term in seen_terms:
            continue
        seen_terms.add(term)

        # Grab containing clause for richer evidence context, or fallback to exact term
        quote = raw_request[match.start() : match.end()]
        for c_start, c_end, c_text in clauses:
            if c_start <= match.start() < c_end:
                quote = c_text if len(c_text) <= 220 else raw_request[match.start() : match.end()]
                break

        flags.append(
            VagueTermFlag(
                term=match.group(0),
                source_quote=quote,
                start_char=match.start(),
                end_char=match.end(),
                reason=reason,
                impact_note=ensure_cautious_wording(impact),
                suggested_clarification=clarification,
            )
        )
    return flags


def _extract_clause_title(clause: str, category: RequirementCategory) -> str:
    cat_labels = {
        RequirementCategory.OBJECTIVE: "Project Objective",
        RequirementCategory.AUDIENCE: "Target Audience",
        RequirementCategory.TIMELINE: "Timeline & Launch",
        RequirementCategory.BUDGET: "Budget & Investment",
        RequirementCategory.DESIGN: "Design & Brand Direction",
        RequirementCategory.INTEGRATION: "Third-Party Integrations",
        RequirementCategory.COMPLIANCE: "Security & Compliance",
        RequirementCategory.CONTENT: "Content & Assets",
        RequirementCategory.SUCCESS_METRICS: "Success Metrics",
        RequirementCategory.TECHNICAL: "Technical & Platform",
        RequirementCategory.FUNCTIONAL: "Functional Requirement",
        RequirementCategory.SCOPE: "Requested Scope Item",
    }
    label = cat_labels.get(category, "Scope Item")
    words = clause.strip().split()
    if len(words) <= 6:
        snippet = clause.strip().rstrip(".,;:")
    else:
        snippet = " ".join(words[:6]).rstrip(".,;:") + "…"
    return f"{label}: {snippet}"


def _build_requirements_from_clauses(
    raw_request: str,
    bert_preds: List[dict],
    vague_terms: List[VagueTermFlag],
) -> Tuple[List[RequirementItem], Set[RequirementCategory]]:
    clauses = split_sentences_with_offsets(raw_request)
    vague_lookup = {v.term.lower(): v for v in vague_terms}
    requirements: List[RequirementItem] = []
    covered_categories: Set[RequirementCategory] = set()

    for idx, (start, end, text) in enumerate(clauses):
        if len(text.strip()) < 6:
            continue
        # Skip pure greetings/signoffs
        if re.match(
            r"^(hi|hello|hey|thanks|thank you|best|regards|cheers|please let us know)[\s,!.]*$",
            text.strip(),
            re.IGNORECASE,
        ):
            continue

        pred = bert_preds[idx] if idx < len(bert_preds) else {}
        cat_str = str(pred.get("category", RequirementCategory.SCOPE.value))
        try:
            category = RequirementCategory(cat_str)
        except ValueError:
            category = RequirementCategory.SCOPE

        # Refine category checks for high-precision timeline/budget quotes
        lower = text.lower()
        if _BUDGET_NUM_RE.search(text) or "budget" in lower:
            category = RequirementCategory.BUDGET
        elif _CONCRETE_DATE_RE.search(text) or "asap" in lower or "deadline" in lower or "launch" in lower:
            category = RequirementCategory.TIMELINE

        covered_categories.add(category)

        # Determine matched vague terms inside this clause
        matched_vague = [
            v.term
            for v_key, v in vague_lookup.items()
            if re.search(rf"\b{re.escape(v_key)}\b", text, re.IGNORECASE)
        ]

        is_hedged = bool(pred.get("hedged", False))
        has_concrete_budget = category == RequirementCategory.BUDGET and bool(_BUDGET_NUM_RE.search(text))
        has_concrete_date = category == RequirementCategory.TIMELINE and bool(_CONCRETE_DATE_RE.search(text))
        has_maybe = bool(
            re.search(
                r"\b(maybe|might|possibly|not sure|tbd|later|hopefully|around|roughly|or something|eventually)\b",
                lower,
            )
        )

        # Strict classification rules
        if has_maybe or matched_vague or (category == RequirementCategory.TIMELINE and not has_concrete_date) or (category == RequirementCategory.BUDGET and not has_concrete_budget):
            status = RequirementStatus.UNCLEAR
            reasons: List[str] = []
            if matched_vague:
                reasons.append(f"Contains subjective or unquantified term(s): {', '.join(matched_vague)}.")
            if has_maybe:
                reasons.append("Phrasing indicates tentative or undecided intent.")
            if category == RequirementCategory.TIMELINE and not has_concrete_date:
                reasons.append("Timeline is mentioned without a concrete target date or milestone.")
            if category == RequirementCategory.BUDGET and not has_concrete_budget:
                reasons.append("Budget is mentioned without a specific amount or range.")
            uncertainty_reason = " ".join(reasons) if reasons else "Statement lacks measurable acceptance criteria."
            impact = "May affect estimation accuracy and require follow-up alignment before locking scope."
        else:
            status = RequirementStatus.CONFIRMED
            uncertainty_reason = None
            impact = "Explicitly stated in the request; confirm final acceptance details during kickoff."

        if category == RequirementCategory.TIMELINE and status == RequirementStatus.UNCLEAR:
            impact = "Could delay scheduling and resource allocation until a concrete deadline is agreed."
        elif category == RequirementCategory.BUDGET and status == RequirementStatus.UNCLEAR:
            impact = "May affect technical architecture and scope prioritization if budget ceiling is unclear."
        elif category == RequirementCategory.DESIGN and matched_vague:
            impact = "Could trigger extra UI/UX revision cycles without concrete visual references."

        span = find_exact_span(raw_request, text)
        requirements.append(
            RequirementItem(
                title=_extract_clause_title(text, category),
                category=category,
                summary=text.strip(),
                ai_status=status,
                source_quote=span.text if span else text.strip(),
                span=span,
                grounded=span is not None,
                bert_label=str(pred.get("label", f"{category.value}:signal")),
                bert_confidence=float(pred.get("confidence", 0.6)),
                uncertainty_reason=uncertainty_reason,
                impact_note=ensure_cautious_wording(impact),
                vague_terms=matched_vague,
            )
        )

    return requirements, covered_categories


def _add_missing_requirements(
    raw_request: str,
    requirements: List[RequirementItem],
    covered_categories: Set[RequirementCategory],
) -> Tuple[List[RequirementItem], List[str]]:
    """Append explicit MISSING items for essential brief dimensions absent in the request."""
    lower = raw_request.lower()
    checks: List[Tuple[RequirementCategory, str, str, str, str, bool]] = [
        (
            RequirementCategory.BUDGET,
            "Budget & Cost Envelope",
            "No budget range, ceiling, or engagement model is stated in the request.",
            "Missing budget prevents validating whether proposed scope is commercially viable.",
            "May affect architecture choices and could require re-scoping after proposals are shared.",
            RequirementCategory.BUDGET not in covered_categories and not _BUDGET_NUM_RE.search(raw_request),
        ),
        (
            RequirementCategory.TIMELINE,
            "Target Launch Timeline",
            "No concrete delivery date, milestone schedule, or launch window is defined.",
            "Missing timeline leaves urgency and phase boundaries ambiguous.",
            "Could delay staffing commitments and sprint planning.",
            RequirementCategory.TIMELINE not in covered_categories and not _CONCRETE_DATE_RE.search(raw_request),
        ),
        (
            RequirementCategory.AUDIENCE,
            "Primary Target Audience & Roles",
            "Target users, personas, or permission roles are not clearly identified.",
            "Without clear user roles, onboarding, UX flows, and access controls remain unspecified.",
            "May affect information architecture and authentication design.",
            RequirementCategory.AUDIENCE not in covered_categories,
        ),
        (
            RequirementCategory.SUCCESS_METRICS,
            "Success Criteria & KPIs",
            "No measurable outcome or acceptance metric is specified for evaluating the MVP.",
            "No definition of done or post-launch metric appears in the client request.",
            "Could lead to differing expectations around what constitutes a successful launch.",
            RequirementCategory.SUCCESS_METRICS not in covered_categories,
        ),
        (
            RequirementCategory.CONTENT,
            "Content, Copy & Brand Assets",
            "Ownership of copywriting, product imagery, and brand guidelines is not specified.",
            "Unclear whether the client provides final copy/assets or expects production support.",
            "Could delay frontend completion and launch readiness if assets arrive late.",
            RequirementCategory.CONTENT not in covered_categories and "figma" not in lower and "brand" not in lower,
        ),
    ]

    # Conditionally check compliance/auth if sensitive domain keywords appear
    sensitive_hits = any(k in lower for k in ("payment", "stripe", "checkout", "health", "patient", "login", "auth", "user data", "personal data"))
    if sensitive_hits and RequirementCategory.COMPLIANCE not in covered_categories:
        checks.append(
            (
                RequirementCategory.COMPLIANCE,
                "Security, Privacy & Compliance Needs",
                "Request involves user accounts, data, or payments without specifying security/compliance requirements.",
                "No mention of GDPR/PCI/HIPAA, data retention, or authentication standards.",
                "May affect backend architecture, audit scope, and launch approval.",
                True,
            )
        )

    missing_fields: List[str] = []
    for category, title, summary, reason, impact, is_missing in checks:
        if is_missing:
            missing_fields.append(title)
            requirements.append(
                RequirementItem(
                    title=title,
                    category=category,
                    summary=summary,
                    ai_status=RequirementStatus.MISSING,
                    source_quote="",
                    span=None,
                    grounded=True,
                    uncertainty_reason=reason,
                    impact_note=ensure_cautious_wording(impact),
                    vague_terms=[],
                )
            )
    return requirements, missing_fields


def _detect_risks_and_contradictions(
    raw_request: str,
    requirements: List[RequirementItem],
    vague_terms: List[VagueTermFlag],
    missing_fields: List[str],
) -> Tuple[List[RiskAlert], List[RiskAlert]]:
    lower = raw_request.lower()
    risks: List[RiskAlert] = []
    contradictions: List[RiskAlert] = []

    # 1. Aggressive timeline vs complex scope contradiction
    aggressive_time = bool(re.search(r"\b(asap|urgent|immediately|next week|few days|1 week|2 weeks|two weeks)\b", lower))
    complex_scope_terms = [
        t for t in ("ios", "android", "mobile app", "payment", "stripe", "marketplace", "ai", "chatbot", "crm", "erp", "dashboard", "admin", "multi-tenant", "analytics", "subscription")
        if re.search(rf"\b{re.escape(t)}\b", lower)
    ]
    if aggressive_time and len(complex_scope_terms) >= 2:
        time_match = re.search(r"\b(asap|urgent|immediately|next week|few days|1 week|2 weeks|two weeks)\b", raw_request, re.IGNORECASE)
        ev = [time_match.group(0)] if time_match else []
        ev.extend(complex_scope_terms[:3])
        c = RiskAlert(
            title="Aggressive Timeline vs. Multi-Component Scope",
            kind=RiskKind.CONTRADICTION,
            severity=RiskSeverity.CRITICAL,
            description=(
                f"Request signals an urgent timeline while also asking for multiple complex capabilities ({', '.join(complex_scope_terms[:4])})."
            ),
            evidence_quotes=ev,
            impact_note="Could delay delivery or compromise testing and stability unless scope is phased into an initial MVP.",
        )
        contradictions.append(c)
        risks.append(c)

    # 2. Low budget vs premium/enterprise/custom ambition contradiction
    low_budget = bool(re.search(r"\b(tight budget|low budget|small budget|cheap|minimal budget|limited budget|low cost|bootstrap)\b", lower))
    high_ambition = [t for t in ("premium", "enterprise", "luxury", "custom ai", "bespoke", "world-class", "scalable", "mobile app", "marketplace") if re.search(rf"\b{re.escape(t)}\b", lower)]
    if low_budget and high_ambition:
        b_match = re.search(r"\b(tight budget|low budget|small budget|cheap|minimal budget|limited budget|low cost|bootstrap)\b", raw_request, re.IGNORECASE)
        ev = [b_match.group(0)] if b_match else []
        ev.extend(high_ambition[:3])
        c = RiskAlert(
            title="Constrained Budget vs. High-Ambition Expectations",
            kind=RiskKind.CONTRADICTION,
            severity=RiskSeverity.HIGH,
            description=(
                f"Request pairs a tight budget constraint with high-effort descriptors/features ({', '.join(high_ambition[:3])})."
            ),
            evidence_quotes=ev,
            impact_note="May affect achievable polish and feature depth; phased trade-offs could be required.",
        )
        contradictions.append(c)
        risks.append(c)

    # 3. "Simple" / "Minimal" paired with broad feature surface
    simple_match = re.search(r"\b(simple|minimal|basic|lightweight)\b", raw_request, re.IGNORECASE)
    if simple_match and len(complex_scope_terms) >= 3:
        c = RiskAlert(
            title="\"Simple\" Framing vs. Broad Feature List",
            kind=RiskKind.CONTRADICTION,
            severity=RiskSeverity.HIGH,
            description=(
                f"The request calls the build '{simple_match.group(0)}' while mentioning {len(complex_scope_terms)} distinct capabilities ({', '.join(complex_scope_terms[:4])})."
            ),
            evidence_quotes=[simple_match.group(0), *complex_scope_terms[:3]],
            impact_note="Could lead to mismatched scope expectations and underestimated engineering effort.",
        )
        contradictions.append(c)
        risks.append(c)

    # 4. Conflicting numeric timelines or budgets inside the same text
    weeks = sorted({int(w) for w in _WEEK_COUNT_RE.findall(raw_request)})
    if len(weeks) >= 2:
        c = RiskAlert(
            title="Multiple Different Week Timelines Mentioned",
            kind=RiskKind.CONTRADICTION,
            severity=RiskSeverity.HIGH,
            description=f"Detected conflicting timeline references ({', '.join(f'{w} weeks' for w in weeks)}).",
            evidence_quotes=[f"{w} weeks" for w in weeks],
            impact_note="May cause milestone confusion unless primary launch vs. phase-2 dates are separated.",
        )
        contradictions.append(c)
        risks.append(c)

    budgets = list(dict.fromkeys(m.strip() for m in _BUDGET_NUM_RE.findall(raw_request)))
    if len(budgets) >= 3:
        c = RiskAlert(
            title="Multiple Budget Figures Need Reconciliation",
            kind=RiskKind.BUDGET_RISK,
            severity=RiskSeverity.MEDIUM,
            description=f"Several monetary figures appear in the request ({', '.join(budgets[:4])}).",
            evidence_quotes=budgets[:4],
            impact_note="Could blur which figure represents the MVP cap versus future phase budgets.",
        )
        risks.append(c)

    # 5. Vague term aggregate risk
    if vague_terms:
        severity = RiskSeverity.HIGH if len(vague_terms) >= 3 else RiskSeverity.MEDIUM
        risks.append(
            RiskAlert(
                title=f"{len(vague_terms)} Subjective / Vague Term(s) Flagged",
                kind=RiskKind.VAGUE_TERM,
                severity=severity,
                description=(
                    "Detected ambiguous descriptors without measurable acceptance criteria: "
                    + ", ".join(f'"{v.term}"' for v in vague_terms[:6])
                    + "."
                ),
                evidence_quotes=[v.term for v in vague_terms[:6]],
                impact_note="May cause subjective revision cycles and scope drift during design and QA.",
            )
        )

    # 6. Missing critical fields risk
    critical_missing = [f for f in missing_fields if any(k in f.lower() for k in ("budget", "timeline", "security", "compliance"))]
    if critical_missing:
        risks.append(
            RiskAlert(
                title=f"Critical Brief Fields Missing ({len(critical_missing)})",
                kind=RiskKind.MISSING_CRITICAL,
                severity=RiskSeverity.CRITICAL if len(critical_missing) >= 2 else RiskSeverity.HIGH,
                description=(
                    "Core commercial or delivery constraints are absent from the client request: "
                    + ", ".join(critical_missing)
                    + "."
                ),
                evidence_quotes=[],
                impact_note="Could delay kickoff sign-off and increase the risk of mismatched cost or schedule estimates.",
            )
        )

    # Sort risks by severity
    order = {RiskSeverity.CRITICAL: 0, RiskSeverity.HIGH: 1, RiskSeverity.MEDIUM: 2, RiskSeverity.LOW: 3}
    risks.sort(key=lambda r: order.get(r.severity, 9))
    contradictions.sort(key=lambda r: order.get(r.severity, 9))
    return risks, contradictions


def _shorten_quote(quote: str, limit: int = 88) -> str:
    cleaned = re.sub(r"\s+", " ", (quote or "").strip())
    if len(cleaned) <= limit:
        return cleaned
    return cleaned[:limit].rsplit(" ", 1)[0].rstrip(".,;:") + "…"


def _extract_scope_anchors(
    project_title: str,
    requirements: List[RequirementItem],
) -> Tuple[str, List[str]]:
    """Build a short human-readable anchor phrase and concrete feature hints from this request."""
    raw_blob = " ".join(r.source_quote for r in requirements if r.source_quote).lower()
    domain_phrases = [
        ("portfolio", "portfolio site"),
        ("case stud", "case studies"),
        ("resume", "resume/CV"),
        ("github", "GitHub integrations"),
        ("fitness", "fitness booking app"),
        ("gym", "gym/studio workflow"),
        ("workout", "workout/class schedule"),
        ("trainer", "trainer schedules"),
        ("booking", "booking flow"),
        ("membership", "memberships"),
        ("store", "online storefront"),
        ("checkout", "checkout flow"),
        ("stripe", "Stripe payments"),
        ("hubspot", "HubSpot sync"),
        ("sso", "SSO login"),
        ("dashboard", "analytics dashboard"),
        ("mobile app", "mobile app"),
        ("admin panel", "admin panel"),
    ]
    hits: List[str] = []
    for needle, label in domain_phrases:
        if needle in raw_blob and label not in hits:
            hits.append(label)

    if hits:
        anchor = ", ".join(hits[:3])
    else:
        anchor = project_title
    return anchor, hits


def _extract_integration_tokens(text: str) -> List[str]:
    known = [
        "Stripe", "PayPal", "HubSpot", "Salesforce", "Slack", "Google SSO", "Google Calendar",
        "Calendly", "Apple Pay", "Twilio", "WhatsApp", "GitHub", "LinkedIn", "Shopify",
        "WordPress", "Mailchimp", "Zapier", "Auth0", "Clerk", "Zoom",
    ]
    lower = text.lower()
    return [k for k in known if k.lower() in lower]


def _build_questions(
    project_title: str,
    requirements: List[RequirementItem],
    contradictions: List[RiskAlert],
    vague_terms: List[VagueTermFlag],
    missing_fields: Optional[List[str]] = None,
) -> List[ClarificationQuestion]:
    """Synthesize non-redundant, context-anchored clarification questions.

    Uses actual extracted requirements (especially Unclear/Missing with
    `source_quote` and `uncertainty_reason`), `contradictions`, and
    `project_title`. Every emitted question carries `source_quote` or `gap_key`.
    """
    questions: List[ClarificationQuestion] = []
    seen_gap_keys: Set[str] = set()
    covered_vague_terms: Set[str] = set()

    scope_anchor, domain_hits = _extract_scope_anchors(project_title, requirements)
    all_req_text = " ".join(r.source_quote for r in requirements if r.source_quote).lower()
    is_portfolio = "portfolio" in all_req_text or "resume" in all_req_text or "case stud" in all_req_text
    is_booking_fitness = any(k in all_req_text for k in ("fitness", "gym", "workout", "trainer", "class"))
    is_commerce = any(k in all_req_text for k in ("store", "shop", "checkout", "cart", "subscription", "membership"))
    has_sensitive_data = any(
        k in all_req_text
        for k in ("payment", "stripe", "paypal", "checkout", "health", "patient", "login", "auth", "sso", "user data", "personal data", "membership", "booking")
    )

    def add_q(
        question: str,
        priority: QuestionPriority,
        rationale: str,
        related_field: str,
        source_quote: Optional[str] = None,
        gap_key: Optional[str] = None,
    ) -> None:
        cleaned_quote = (source_quote or "").strip() or None
        cleaned_key = (gap_key or "").strip() or None
        # Hard anchor invariant: drop unanchored boilerplate
        if not cleaned_quote and not cleaned_key:
            return
        dedupe_key = (cleaned_key or related_field).lower().strip()
        if dedupe_key in seen_gap_keys:
            return
        seen_gap_keys.add(dedupe_key)
        questions.append(
            ClarificationQuestion(
                question=question,
                priority=priority,
                rationale=rationale,
                related_field=related_field,
                source_quote=cleaned_quote,
                gap_key=cleaned_key,
            )
        )

    # 1. Contradictions first — quote the conflicting terms directly
    for c in contradictions:
        ev = [e for e in c.evidence_quotes if e]
        ev_str = ", ".join(f'"{e}"' for e in ev[:3])
        quote_ref = ", ".join(ev[:3]) if ev else None
        title_low = c.title.lower()

        if "timeline" in title_low or "week" in title_low:
            if len(ev) >= 2:
                q_text = (
                    f'For "{project_title}", your request cites {ev_str} — which deadline is firm for v1, '
                    f'and which items in {scope_anchor} can move to phase 2?'
                )
            else:
                q_text = (
                    f'For "{project_title}", "{ev[0] if ev else "this timeline"}" may conflict with {scope_anchor} — '
                    "what is the exact launch date and what can be deferred?"
                )
            add_q(
                q_text,
                QuestionPriority.CRITICAL,
                c.description,
                "Timeline / Scope Trade-off",
                source_quote=quote_ref,
                gap_key="contradiction:timeline_vs_scope",
            )
        elif "budget" in title_low:
            add_q(
                f'For "{project_title}", you paired {ev_str or "a tight budget with broad ambition"} — '
                f"which 2–3 must-have capabilities in {scope_anchor} should take priority within that budget?",
                QuestionPriority.CRITICAL,
                c.description,
                "Budget / Scope Priority",
                source_quote=quote_ref,
                gap_key="contradiction:budget_vs_scope",
            )
        elif "simple" in title_low:
            simple_word = ev[0] if ev else "simple"
            covered_vague_terms.add(simple_word.lower())
            add_q(
                f'You described "{project_title}" as "{simple_word}" alongside {scope_anchor} — '
                "which exact user flows must ship on day one for v1?",
                QuestionPriority.HIGH,
                c.description,
                "MVP Boundary",
                source_quote=quote_ref,
                gap_key="contradiction:simple_vs_scope",
            )
        else:
            add_q(
                f'In "{project_title}", we spotted a conflict involving {ev_str or c.title} — '
                "which constraint takes precedence before we finalize scope?",
                QuestionPriority.HIGH,
                c.description,
                c.title[:48],
                source_quote=quote_ref,
                gap_key=f"contradiction:{re.sub(r'[^a-z0-9]+', '_', title_low).strip('_')[:32]}",
            )

    # 2. Unclear requirements — anchored directly to each requirement's source_quote & uncertainty_reason
    unclear_reqs = [r for r in requirements if r.ai_status == RequirementStatus.UNCLEAR]
    design_vague_quotes: List[str] = []
    design_vague_words: List[str] = []

    _visual_vague_terms = {"modern", "premium", "clean", "sleek", "minimal", "clunky"}
    for req in unclear_reqs:
        short_q = _shorten_quote(req.source_quote)
        reason_hint = req.uncertainty_reason or "acceptance criteria are not yet defined"
        req_terms = [t.lower() for t in req.vague_terms]

        if req.category == RequirementCategory.DESIGN and req.vague_terms:
            visual_hits = [t for t in req.vague_terms if t.lower() in _visual_vague_terms]
            if visual_hits:
                for t in visual_hits:
                    if t.lower() not in design_vague_words:
                        design_vague_words.append(t)
                        covered_vague_terms.add(t.lower())
                if req.source_quote:
                    design_vague_quotes.append(req.source_quote)
                continue

        if req.category == RequirementCategory.TIMELINE:
            if "contradiction:timeline_vs_scope" in seen_gap_keys:
                continue
            add_q(
                f'You wrote "{short_q}" for "{project_title}" — what exact target launch date or milestone week should we plan around?',
                QuestionPriority.HIGH,
                reason_hint,
                "Launch Timeline",
                source_quote=req.source_quote,
                gap_key="unclear:timeline",
            )
        elif req.category == RequirementCategory.BUDGET:
            if "contradiction:budget_vs_scope" in seen_gap_keys:
                continue
            add_q(
                f'You noted "{short_q}" for "{project_title}" — what concrete budget range or cap should guide scope and trade-offs?',
                QuestionPriority.CRITICAL,
                reason_hint,
                "Budget Envelope",
                source_quote=req.source_quote,
                gap_key="unclear:budget",
            )
        elif req.category == RequirementCategory.INTEGRATION:
            tokens = _extract_integration_tokens(req.source_quote)
            if tokens:
                target_label = ", ".join(tokens[:3])
                q_text = (
                    f'Regarding {target_label} mentioned in "{short_q}", which account/API tier will we connect to, '
                    "and do you already have credentials or sandbox access?"
                )
            else:
                q_text = (
                    f'Regarding the planned integration in "{short_q}", which provider/API tier will we connect to, '
                    "and do you already have credentials or sandbox access?"
                )
            add_q(
                q_text,
                QuestionPriority.HIGH,
                reason_hint,
                f"Integration: {', '.join(tokens[:2])}" if tokens else "Integration Details",
                source_quote=req.source_quote,
                gap_key=f"unclear:integration:{'_'.join(t.lower().replace(' ', '') for t in tokens[:2]) or req.id}",
            )
        else:
            # Synthesize a targeted question directly from the quoted unclear clause
            for t in req_terms:
                covered_vague_terms.add(t)
            term_clause = (
                f' (specifically what "{", ".join(req.vague_terms[:2])}" means here)'
                if req.vague_terms
                else ""
            )
            add_q(
                f'Could you clarify "{short_q}"{term_clause} for "{project_title}" — what concrete behavior or acceptance criteria should we commit to?',
                QuestionPriority.MEDIUM,
                reason_hint,
                req.title.split(":", 1)[0].strip(),
                source_quote=req.source_quote,
                gap_key=f"unclear:{req.category.value}:{req.id}",
            )

    # Consolidated quote-anchored design question if vague aesthetic terms appeared
    if design_vague_words:
        joined_words = ", ".join(f'"{w}"' for w in design_vague_words[:4])
        add_q(
            f'For "{project_title}", you asked for {joined_words} styling — can you share 2–3 reference sites/apps that capture that exact look for {scope_anchor}?',
            QuestionPriority.HIGH,
            "Translates subjective visual descriptors present in the request into concrete design references.",
            "Visual Reference Direction",
            source_quote=design_vague_quotes[0] if design_vague_quotes else None,
            gap_key="vague:design_direction",
        )

    # Any remaining uncovered vague terms (e.g. from clauses classified differently)
    for vt in vague_terms:
        v_low = vt.term.lower()
        if v_low in covered_vague_terms:
            continue
        if v_low in {"asap", "urgent", "soon"} and (
            "contradiction:timeline_vs_scope" in seen_gap_keys
            or "unclear:timeline" in seen_gap_keys
        ):
            continue
        if v_low in {"simple", "basic"} and "contradiction:simple_vs_scope" in seen_gap_keys:
            continue
        if v_low in {"modern", "premium", "clean", "sleek", "minimal"} and "vague:design_direction" in seen_gap_keys:
            continue
        covered_vague_terms.add(v_low)
        add_q(
            f'You used "{vt.term}" in "{_shorten_quote(vt.source_quote)}" — {vt.suggested_clarification}',
            QuestionPriority.MEDIUM,
            vt.reason,
            f"Term: {vt.term}",
            source_quote=vt.source_quote,
            gap_key=f"vague:{v_low}",
        )

    # 3. Missing requirements — driven directly from MISSING RequirementItems, tailored to domain (no generic boilerplate)
    missing_reqs = [r for r in requirements if r.ai_status == RequirementStatus.MISSING]
    missing_titles_fallback = set(missing_fields or [])
    if not missing_reqs and missing_titles_fallback:
        # Handle callers passing only missing_fields
        for mf in missing_titles_fallback:
            mf_low = mf.lower()
            cat = RequirementCategory.SCOPE
            if "budget" in mf_low:
                cat = RequirementCategory.BUDGET
            elif "timeline" in mf_low:
                cat = RequirementCategory.TIMELINE
            elif "audience" in mf_low:
                cat = RequirementCategory.AUDIENCE
            elif "success" in mf_low or "metric" in mf_low:
                cat = RequirementCategory.SUCCESS_METRICS
            elif "content" in mf_low:
                cat = RequirementCategory.CONTENT
            elif "security" in mf_low or "compliance" in mf_low:
                cat = RequirementCategory.COMPLIANCE
            missing_reqs.append(
                RequirementItem(
                    title=mf,
                    category=cat,
                    summary=f"{mf} was not specified in the request.",
                    ai_status=RequirementStatus.MISSING,
                    source_quote="",
                    uncertainty_reason=f"Missing {mf.lower()} for {project_title}.",
                    impact_note="May affect estimation accuracy until confirmed.",
                )
            )

    for req in missing_reqs:
        cat = req.category
        gap_key = f"missing:{cat.value}"
        rat = req.uncertainty_reason or f"{req.title} is absent from the client request for {project_title}."

        if cat == RequirementCategory.BUDGET:
            if "contradiction:budget_vs_scope" in seen_gap_keys or "unclear:budget" in seen_gap_keys:
                continue
            add_q(
                f'What budget range or hard cap is set aside for "{project_title}" ({scope_anchor}), and do you prefer fixed-scope or phased milestones?',
                QuestionPriority.CRITICAL,
                rat,
                "Missing: Budget Envelope",
                gap_key=gap_key,
            )
        elif cat == RequirementCategory.TIMELINE:
            if "contradiction:timeline_vs_scope" in seen_gap_keys or "unclear:timeline" in seen_gap_keys:
                continue
            add_q(
                f'What target launch date or external deadline applies to "{project_title}" ({scope_anchor})?',
                QuestionPriority.CRITICAL,
                rat,
                "Missing: Target Launch Date",
                gap_key=gap_key,
            )
        elif cat == RequirementCategory.COMPLIANCE:
            # Drop boilerplate compliance question when request has no auth/payment/personal-data signals
            if not has_sensitive_data:
                continue
            data_hint = (
                "member bookings, accounts, and payments"
                if is_booking_fitness
                else "payments or user accounts"
            )
            add_q(
                f'Since "{project_title}" involves {data_hint}, are there specific privacy, PCI/GDPR, or role-permission rules we must meet before launch?',
                QuestionPriority.HIGH,
                rat,
                "Missing: Security & Compliance",
                gap_key=gap_key,
            )
        elif cat == RequirementCategory.AUDIENCE:
            if is_portfolio:
                q_text = (
                    f'Who is the primary audience for "{project_title}" (e.g., hiring managers, freelance clients, or peers), and what main action should they take?'
                )
            elif is_booking_fitness:
                q_text = (
                    f'Which roles will use "{project_title}" in v1 (e.g., gym members, trainers, front-desk admins), and what permissions does each role need?'
                )
            else:
                q_text = (
                    f'Who are the primary user roles for "{project_title}" ({scope_anchor}), and what single task matters most for each in v1?'
                )
            add_q(q_text, QuestionPriority.HIGH, rat, "Missing: Audience & Roles", gap_key=gap_key)
        elif cat == RequirementCategory.CONTENT:
            if is_portfolio:
                asset_examples = "project case studies, bio copy, screenshots, and resume PDF"
            elif is_booking_fitness:
                asset_examples = "class descriptions, trainer photos, schedule rules, and pricing tiers"
            elif is_commerce:
                asset_examples = "product catalog data, photos, pricing, and policy copy"
            else:
                asset_examples = f"final copy, media assets, and brand guidelines for {scope_anchor}"
            add_q(
                f'Will your team provide the {asset_examples} for "{project_title}", or should content production be included in scope?',
                QuestionPriority.MEDIUM,
                rat,
                "Missing: Content & Assets",
                gap_key=gap_key,
            )
        elif cat == RequirementCategory.SUCCESS_METRICS:
            if is_portfolio:
                metric_examples = "inbound project inquiries, recruiter contacts, or resume downloads"
            elif is_booking_fitness:
                metric_examples = "completed class bookings, trial-to-member conversion, or reduced no-shows"
            elif is_commerce:
                metric_examples = "checkout conversion rate, subscription retention, or average order value"
            else:
                metric_examples = f"measurable outcomes tied to {scope_anchor}"
            add_q(
                f'How will you judge success for "{project_title}" 60–90 days after launch (e.g., {metric_examples})?',
                QuestionPriority.MEDIUM,
                rat,
                "Missing: Success Metrics",
                gap_key=gap_key,
            )
        else:
            add_q(
                f'For "{project_title}", {req.title} is missing — what constraints or expectations should we document for {scope_anchor}?',
                QuestionPriority.MEDIUM,
                rat,
                f"Missing: {req.title}",
                gap_key=gap_key,
            )

    prio_order = {
        QuestionPriority.CRITICAL: 0,
        QuestionPriority.HIGH: 1,
        QuestionPriority.MEDIUM: 2,
        QuestionPriority.LOW: 3,
    }
    questions.sort(key=lambda q: prio_order.get(q.priority, 9))
    return questions[:12]


def _build_deliverables(
    requirements: List[RequirementItem],
    missing_fields: List[str],
    vague_terms: List[VagueTermFlag],
) -> List[DeliverableItem]:
    """Generate an actionable checklist grounded strictly in analyzed items."""
    deliverables: List[DeliverableItem] = [
        DeliverableItem(
            title="Kickoff Discovery & Scope Sign-Off Document",
            category="Discovery",
            description="Lock confirmed v1 features, out-of-scope list, and open risk owners before build.",
            status_hint=RequirementStatus.UNCLEAR if missing_fields else RequirementStatus.CONFIRMED,
        )
    ]

    cats = {r.category for r in requirements if r.ai_status != RequirementStatus.MISSING}
    if RequirementCategory.DESIGN in cats or vague_terms:
        deliverables.append(
            DeliverableItem(
                title="Visual Direction Moodboard & Core Wireframes",
                category="Design",
                description="Align on layout hierarchy, typography, and reference sites prior to full UI.",
                status_hint=RequirementStatus.UNCLEAR if vague_terms else RequirementStatus.CONFIRMED,
            )
        )

    # Add up to 4 grounded functional/integration deliverables tied directly to extracted requirements
    seen_titles: Set[str] = set()
    for req in requirements:
        if req.ai_status == RequirementStatus.MISSING:
            continue
        if req.category in {RequirementCategory.FUNCTIONAL, RequirementCategory.INTEGRATION, RequirementCategory.TECHNICAL, RequirementCategory.OBJECTIVE}:
            clean_title = req.title.split(":", 1)[-1].strip()
            if len(clean_title) < 4 or clean_title.lower() in seen_titles:
                continue
            seen_titles.add(clean_title.lower())
            deliverables.append(
                DeliverableItem(
                    title=f"Implement: {clean_title}",
                    category=req.category.value.capitalize(),
                    description=f"Grounded in client statement: \"{req.source_quote[:110]}\"",
                    status_hint=req.ai_status,
                    source_requirement_id=req.id,
                )
            )
        if len(deliverables) >= 7:
            break

    if RequirementCategory.COMPLIANCE in {r.category for r in requirements}:
        deliverables.append(
            DeliverableItem(
                title="Security, Privacy & Compliance Review Checklist",
                category="QA & Compliance",
                description="Verify auth, data protection, and applicable regulatory requirements.",
                status_hint=RequirementStatus.MISSING,
            )
        )

    deliverables.append(
        DeliverableItem(
            title="QA Testing, Responsive Verification & Launch Handoff",
            category="Delivery",
            description="End-to-end verification of agreed acceptance criteria and deployment docs.",
            status_hint=RequirementStatus.UNCLEAR,
        )
    )
    return deliverables


def _build_editable_brief(
    title: str,
    requirements: List[RequirementItem],
    missing_fields: List[str],
) -> EditableBrief:
    def join_cat(cat: RequirementCategory, default: str) -> str:
        quotes = [r.source_quote for r in requirements if r.category == cat and r.source_quote]
        return " | ".join(quotes[:2]) if quotes else default

    # Extract explicit responsibility & dependency statements only (never invent!)
    resp_quotes = [
        r.source_quote
        for r in requirements
        if r.source_quote
        and re.search(
            r"\b(will provide|will supply|will send|responsible for|handled by|our team will|marketing team|client will)\b",
            r.source_quote,
            re.IGNORECASE,
        )
    ]
    dep_quotes = [
        r.source_quote
        for r in requirements
        if r.source_quote
        and re.search(
            r"\b(depends on|dependency|blocked by|requires access|sandbox approval|waiting on|third[- ]party|api access)\b",
            r.source_quote,
            re.IGNORECASE,
        )
    ]
    confirmed_quotes = [
        r.source_quote
        for r in requirements
        if r.ai_status == RequirementStatus.CONFIRMED and r.source_quote
    ]
    objective_quotes = [
        r.source_quote
        for r in requirements
        if r.category == RequirementCategory.OBJECTIVE and r.source_quote
    ]

    confirmed = sum(1 for r in requirements if r.ai_status == RequirementStatus.CONFIRMED)
    unclear = sum(1 for r in requirements if r.ai_status == RequirementStatus.UNCLEAR)
    missing = sum(1 for r in requirements if r.ai_status == RequirementStatus.MISSING)

    exec_summary = (
        f"Evidence-backed draft brief extracted from the original client request. "
        f"Identified {confirmed} confirmed, {unclear} unclear, and {missing} missing requirement items. "
        "All unconfirmed assumptions remain flagged pending client clarification."
    )

    return EditableBrief(
        title=title,
        executive_summary=exec_summary,
        objectives=" | ".join(objective_quotes[:2]) if objective_quotes else "To be confirmed with client.",
        scope_summary=" | ".join(confirmed_quotes[:3]) if confirmed_quotes else "To be confirmed — scope items need clarification.",
        target_audience=join_cat(RequirementCategory.AUDIENCE, "To be confirmed with client."),
        timeline_summary=join_cat(RequirementCategory.TIMELINE, "To be confirmed — no concrete deadline stated."),
        budget_summary=join_cat(RequirementCategory.BUDGET, "To be confirmed — no budget range stated."),
        technical_notes=join_cat(RequirementCategory.TECHNICAL, join_cat(RequirementCategory.INTEGRATION, "No specific tech stack constraints stated.")),
        responsibilities=" | ".join(resp_quotes[:2]) if resp_quotes else "To be confirmed — ownership of copy, assets, and sign-off not specified.",
        dependencies=" | ".join(dep_quotes[:2]) if dep_quotes else "To be confirmed — no explicit external dependencies stated.",
        constraints_and_assumptions=(
            "Open gaps requiring written sign-off: " + ", ".join(missing_fields)
            if missing_fields
            else "Validate all highlighted vague terms before finalizing fixed estimates."
        ),
        out_of_scope="Explicitly document deferred phase-2 features once v1 priorities are confirmed.",
    )


def run_heuristic_analysis(
    raw_request: str,
    bert_preds: List[dict],
    project_title: Optional[str] = None,
) -> Dict[str, object]:
    title = _derive_title(raw_request, project_title)
    vague_terms = _detect_vague_terms(raw_request)
    requirements, covered_categories = _build_requirements_from_clauses(
        raw_request, bert_preds, vague_terms
    )
    requirements, missing_fields = _add_missing_requirements(
        raw_request, requirements, covered_categories
    )
    risks, contradictions = _detect_risks_and_contradictions(
        raw_request, requirements, vague_terms, missing_fields
    )
    questions = _build_questions(
        project_title=title,
        requirements=requirements,
        contradictions=contradictions,
        vague_terms=vague_terms,
        missing_fields=missing_fields,
    )
    deliverables = _build_deliverables(requirements, missing_fields, vague_terms)
    brief = _build_editable_brief(title, requirements, missing_fields)

    return {
        "project_title": title,
        "brief": brief,
        "requirements": requirements,
        "vague_terms": vague_terms,
        "risks": risks,
        "contradictions": contradictions,
        "missing_fields": missing_fields,
        "clarification_questions": questions,
        "deliverables": deliverables,
    }
