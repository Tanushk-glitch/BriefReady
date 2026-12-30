"""Markdown and PDF exporters for BriefReady project briefs.

Includes open clarification questions, unresolved/missing items, risk alerts,
source quotes, and explicit heuristic completeness disclaimers.
Uses ReportLab when installed, with a clean pure-Python PDF 1.4 fallback so
PDF export always works even in minimal environments.
"""

from __future__ import annotations

import io
import textwrap
from typing import List

from ..schemas import ProjectDocument, RequirementStatus


def export_markdown(project: ProjectDocument) -> str:
    lines: List[str] = []
    c = project.completeness

    lines.append(f"# {project.title}")
    lines.append("")
    lines.append(f"> **BriefReady** — *Clarity Before Commitment.*  ")
    if project.client_name:
        lines.append(f"> **Client:** {project.client_name}  ")
    lines.append(f"> **Version:** v{project.current_version} | **Updated:** {project.updated_at.strftime('%Y-%m-%d %H:%M UTC')}  ")
    lines.append(
        f"> **Status:** {project.status.value.replace('_', ' ').title()} | "
        f"**{c.label}:** {c.score_pct}% *(Confirmed: {c.confirmed_count}, Unclear: {c.unclear_count}, Missing: {c.missing_count})*"
    )
    lines.append("")
    lines.append(f"*{c.disclaimer}*")
    lines.append("")

    # Brief Summary
    lines.append("## 1. Project Brief Summary")
    lines.append("")
    lines.append(project.brief.executive_summary or "_No executive summary recorded._")
    lines.append("")
    lines.append(f"- **Objectives:** {project.brief.objectives or 'To be confirmed'}")
    lines.append(f"- **Confirmed Scope:** {project.brief.scope_summary or 'To be confirmed'}")
    lines.append(f"- **Target Audience:** {project.brief.target_audience or 'To be confirmed'}")
    lines.append(f"- **Timeline:** {project.brief.timeline_summary or 'To be confirmed'}")
    lines.append(f"- **Budget:** {project.brief.budget_summary or 'To be confirmed'}")
    lines.append(f"- **Technical Notes:** {project.brief.technical_notes or 'Not specified'}")
    lines.append(f"- **Responsibilities:** {project.brief.responsibilities or 'To be confirmed'}")
    lines.append(f"- **Dependencies:** {project.brief.dependencies or 'To be confirmed'}")
    lines.append(f"- **Constraints & Assumptions:** {project.brief.constraints_and_assumptions or 'None documented'}")
    lines.append(f"- **Out of Scope:** {project.brief.out_of_scope or 'To be agreed'}")
    lines.append("")

    # Risk & Contradiction Engine
    if project.risks:
        lines.append("## 2. Risk & Contradiction Alerts")
        lines.append("")
        for risk in project.risks:
            lines.append(
                f"### [{risk.severity.value.upper()}] {risk.title} (`{risk.kind.value}`)"
            )
            lines.append(risk.description)
            if risk.evidence_quotes:
                lines.append(f"- **Evidence:** {', '.join(f'`{q}`' for q in risk.evidence_quotes)}")
            lines.append(f"- **Potential Impact:** {risk.impact_note}")
            lines.append("")

    # Evidence-Backed Requirements
    lines.append("## 3. Evidence-Backed Requirements Matrix")
    lines.append("")
    for req in project.requirements:
        eff = req.effective_status.value.upper()
        override_tag = (
            f" *(Overridden from AI: `{req.ai_status.value.upper()}`)*"
            if req.manual_override is not None
            else ""
        )
        lines.append(f"### [{eff}] {req.title}{override_tag}")
        lines.append(f"- **Category:** {req.category.value.replace('_', ' ').title()}")
        lines.append(f"- **Summary:** {req.summary}")
        if req.source_quote:
            lines.append(f"> **Source Quote:** \"{req.source_quote}\"")
        else:
            lines.append("> **Source Quote:** _Not specified in original client request._")
        if req.uncertainty_reason:
            lines.append(f"- **Uncertainty Reason:** {req.uncertainty_reason}")
        if req.override_note:
            lines.append(f"- **Manual Override Note:** {req.override_note}")
        lines.append(f"- **Impact Note:** {req.impact_note}")
        lines.append("")

    # Unresolved / Missing Items Summary
    unresolved = [r for r in project.requirements if r.effective_status != RequirementStatus.CONFIRMED]
    lines.append("## 4. Open & Unresolved Items")
    lines.append("")
    if unresolved:
        for req in unresolved:
            lines.append(f"- **[{req.effective_status.value.upper()}]** {req.title} — {req.uncertainty_reason or req.summary}")
    else:
        lines.append("- All extracted requirements are currently marked Confirmed.")
    lines.append("")

    # Prioritised Clarification Questions
    lines.append("## 5. Prioritised Clarification Questions")
    lines.append("")
    if project.clarification_questions:
        for idx, q in enumerate(project.clarification_questions, start=1):
            state = "[x]" if q.answered else "[ ]"
            lines.append(f"{idx}. {state} **[{q.priority.value.upper()}]** {q.question}")
            lines.append(f"   - *Why it matters:* {q.rationale}")
            if q.answer_note:
                lines.append(f"   - *Client answer:* {q.answer_note}")
    else:
        lines.append("_No open clarification questions._")
    lines.append("")

    # Deliverables Checklist
    lines.append("## 6. Deliverables Checklist")
    lines.append("")
    done = sum(1 for d in project.deliverables if d.completed)
    total = len(project.deliverables)
    lines.append(f"Progress: **{done}/{total}** deliverables completed.")
    lines.append("")
    for d in project.deliverables:
        box = "x" if d.completed else " "
        lines.append(f"- [{box}] **{d.title}** *({d.category})* — {d.description}")
    lines.append("")

    # Original Request Appendix
    lines.append("## Appendix: Original Client Request (Verbatim)")
    lines.append("")
    lines.append("```text")
    lines.append(project.raw_request.strip())
    lines.append("```")
    lines.append("")

    return "\n".join(lines)


def export_pdf(project: ProjectDocument) -> bytes:
    """Render a clean PDF document; prefer ReportLab, fall back to built-in PDF 1.4."""
    try:
        return _export_pdf_reportlab(project)
    except ImportError:
        return _export_pdf_minimal(project)


def _export_pdf_reportlab(project: ProjectDocument) -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import inch
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, HRFlowable

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.6 * inch,
        bottomMargin=0.6 * inch,
        title=f"BriefReady - {project.title}",
    )
    styles = getSampleStyleSheet()
    navy = colors.HexColor("#0B1220")
    slate = colors.HexColor("#334155")
    muted = colors.HexColor("#64748B")
    emerald = colors.HexColor("#059669")
    amber = colors.HexColor("#D97706")
    rose = colors.HexColor("#E11D48")

    title_style = ParagraphStyle("BRTitle", parent=styles["Title"], textColor=navy, fontSize=18, leading=22, alignment=0, spaceAfter=4)
    sub_style = ParagraphStyle("BRSub", parent=styles["Normal"], textColor=muted, fontSize=9, leading=12, spaceAfter=10)
    h2_style = ParagraphStyle("BRH2", parent=styles["Heading2"], textColor=navy, fontSize=12.5, leading=16, spaceBefore=12, spaceAfter=5)
    body_style = ParagraphStyle("BRBody", parent=styles["Normal"], textColor=slate, fontSize=9.3, leading=13, spaceAfter=4)
    quote_style = ParagraphStyle("BRQuote", parent=styles["Italic"], textColor=colors.HexColor("#1E293B"), fontSize=8.7, leading=12, leftIndent=12, spaceAfter=3)

    def esc(text: str) -> str:
        return (
            (text or "")
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
        )

    def status_color(status_val: str):
        if status_val == "confirmed":
            return emerald
        if status_val == "unclear":
            return amber
        return rose

    story = []
    c = project.completeness
    story.append(Paragraph(esc(project.title), title_style))
    meta = f"BriefReady — Clarity Before Commitment. | Version v{project.current_version} | {project.updated_at.strftime('%Y-%m-%d %H:%M UTC')}"
    if project.client_name:
        meta = f"Client: {project.client_name} | " + meta
    story.append(Paragraph(esc(meta), sub_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#CBD5E1")))
    story.append(Spacer(1, 8))

    story.append(Paragraph(
        f"<b>{esc(c.label)}: {c.score_pct}%</b> — Confirmed: {c.confirmed_count} | Unclear: {c.unclear_count} | Missing: {c.missing_count}",
        body_style,
    ))
    story.append(Paragraph(f"<i>{esc(c.disclaimer)}</i>", sub_style))

    # Brief summary
    story.append(Paragraph("1. Project Brief Summary", h2_style))
    story.append(Paragraph(esc(project.brief.executive_summary), body_style))
    for label, val in [
        ("Objectives", project.brief.objectives),
        ("Confirmed Scope", project.brief.scope_summary),
        ("Target Audience", project.brief.target_audience),
        ("Timeline", project.brief.timeline_summary),
        ("Budget", project.brief.budget_summary),
        ("Technical Notes", project.brief.technical_notes),
        ("Responsibilities", project.brief.responsibilities),
        ("Dependencies", project.brief.dependencies),
        ("Constraints & Assumptions", project.brief.constraints_and_assumptions),
        ("Out of Scope", project.brief.out_of_scope),
    ]:
        story.append(Paragraph(f"<b>{label}:</b> {esc(val or 'To be confirmed')}", body_style))

    # Risks
    if project.risks:
        story.append(Paragraph("2. Risk & Contradiction Alerts", h2_style))
        for risk in project.risks:
            story.append(Paragraph(
                f"<font color='#E11D48'><b>[{risk.severity.value.upper()}]</b></font> <b>{esc(risk.title)}</b> — {esc(risk.description)} <i>({esc(risk.impact_note)})</i>",
                body_style,
            ))

    # Requirements
    story.append(Paragraph("3. Evidence-Backed Requirements & Unresolved Items", h2_style))
    for req in project.requirements:
        eff = req.effective_status.value
        col = status_color(eff).hexval()
        ov = f" [Overridden from AI: {req.ai_status.value.upper()}]" if req.manual_override else ""
        story.append(Paragraph(
            f"<font color='{col}'><b>[{eff.upper()}]</b></font> <b>{esc(req.title)}</b>{esc(ov)}",
            body_style,
        ))
        if req.source_quote:
            story.append(Paragraph(f"&ldquo;{esc(req.source_quote)}&rdquo;", quote_style))
        else:
            story.append(Paragraph("Not specified in original client request.", quote_style))
        if req.uncertainty_reason:
            story.append(Paragraph(f"<i>Uncertainty:</i> {esc(req.uncertainty_reason)}", body_style))
        story.append(Paragraph(f"<i>Impact:</i> {esc(req.impact_note)}", body_style))
        story.append(Spacer(1, 3))

    # Questions
    story.append(Paragraph("4. Prioritised Clarification Questions", h2_style))
    if project.clarification_questions:
        for idx, q in enumerate(project.clarification_questions, start=1):
            done = "[Answered] " if q.answered else ""
            story.append(Paragraph(
                f"{idx}. <b>[{q.priority.value.upper()}]</b> {done}{esc(q.question)} <i>({esc(q.rationale)})</i>",
                body_style,
            ))
    else:
        story.append(Paragraph("No open clarification questions.", body_style))

    # Deliverables
    story.append(Paragraph("5. Deliverables Checklist", h2_style))
    for d in project.deliverables:
        mark = "[x]" if d.completed else "[ ]"
        story.append(Paragraph(
            f"{mark} <b>{esc(d.title)}</b> ({esc(d.category)}) — {esc(d.description)}",
            body_style,
        ))

    # Appendix
    story.append(Paragraph("Appendix: Original Client Request (Verbatim)", h2_style))
    story.append(Paragraph(esc(project.raw_request).replace("\n", "<br/>"), quote_style))

    doc.build(story)
    return buffer.getvalue()


_UNICODE_PUNCT_MAP = str.maketrans({
    "\u2014": "--",   # em dash
    "\u2013": "-",    # en dash
    "\u2018": "'",    # left single quote
    "\u2019": "'",    # right single quote
    "\u201c": '"',    # left double quote
    "\u201d": '"',    # right double quote
    "\u2026": "...",  # ellipsis
    "\u2022": "*",    # bullet
    "\u00a0": " ",    # non-breaking space
})


def _pdf_escape(text: str) -> str:
    normalized = (text or "").translate(_UNICODE_PUNCT_MAP)
    ascii_text = normalized.encode("latin-1", "replace").decode("latin-1")
    return ascii_text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _export_pdf_minimal(project: ProjectDocument) -> bytes:
    """Zero-dependency valid PDF 1.4 writer with line wrapping and pagination."""
    raw_lines: List[str] = [
        f"BRIEFREADY -- {project.title}",
        "Clarity Before Commitment.",
        f"Client: {project.client_name or 'N/A'} | Version: v{project.current_version} | Status: {project.status.value}",
        f"{project.completeness.label}: {project.completeness.score_pct}% "
        f"(Confirmed: {project.completeness.confirmed_count}, Unclear: {project.completeness.unclear_count}, Missing: {project.completeness.missing_count})",
        project.completeness.disclaimer,
        "-" * 80,
        "1. PROJECT BRIEF SUMMARY",
        project.brief.executive_summary,
        f"Objectives: {project.brief.objectives or 'To be confirmed'}",
        f"Confirmed Scope: {project.brief.scope_summary or 'To be confirmed'}",
        f"Target Audience: {project.brief.target_audience or 'To be confirmed'}",
        f"Timeline: {project.brief.timeline_summary or 'To be confirmed'}",
        f"Budget: {project.brief.budget_summary or 'To be confirmed'}",
        f"Technical Notes: {project.brief.technical_notes or 'To be confirmed'}",
        f"Responsibilities: {project.brief.responsibilities or 'To be confirmed'}",
        f"Dependencies: {project.brief.dependencies or 'To be confirmed'}",
        f"Constraints & Assumptions: {project.brief.constraints_and_assumptions or 'To be confirmed'}",
        f"Out of Scope: {project.brief.out_of_scope or 'To be confirmed'}",
        "",
        "2. RISK & CONTRADICTION ALERTS",
    ]
    if project.risks:
        for risk in project.risks:
            raw_lines.append(f"[{risk.severity.value.upper()}] {risk.title}: {risk.description} ({risk.impact_note})")
    else:
        raw_lines.append("No risks or contradictions flagged.")

    raw_lines.extend(["", "3. EVIDENCE-BACKED REQUIREMENTS & UNRESOLVED ITEMS"])
    for req in project.requirements:
        eff = req.effective_status.value.upper()
        ov = f" (Overridden from AI: {req.ai_status.value.upper()})" if req.manual_override else ""
        raw_lines.append(f"[{eff}] {req.title}{ov}")
        raw_lines.append(f"  Quote: \"{req.source_quote}\"" if req.source_quote else "  Quote: Not specified in client request.")
        if req.uncertainty_reason:
            raw_lines.append(f"  Reason: {req.uncertainty_reason}")
        raw_lines.append(f"  Impact: {req.impact_note}")

    raw_lines.extend(["", "4. PRIORITISED CLARIFICATION QUESTIONS"])
    if project.clarification_questions:
        for i, q in enumerate(project.clarification_questions, start=1):
            done = "[Answered] " if q.answered else ""
            raw_lines.append(f"{i}. [{q.priority.value.upper()}] {done}{q.question}")
            if q.rationale:
                raw_lines.append(f"   Rationale: {q.rationale}")
    else:
        raw_lines.append("No open clarification questions.")

    raw_lines.extend(["", "5. DELIVERABLES CHECKLIST"])
    if project.deliverables:
        for d in project.deliverables:
            raw_lines.append(f"{'[x]' if d.completed else '[ ]'} {d.title} ({d.category}) -- {d.description}")
    else:
        raw_lines.append("No deliverables listed.")

    raw_lines.extend(["", "APPENDIX: ORIGINAL CLIENT REQUEST", project.raw_request])

    wrapped: List[str] = []
    for line in raw_lines:
        if not line:
            wrapped.append("")
            continue
        for sub in line.splitlines() or [""]:
            wrapped.extend(textwrap.wrap(sub, width=90) or [""])

    lines_per_page = 52
    pages = [wrapped[i : i + lines_per_page] for i in range(0, len(wrapped), lines_per_page)] or [["BriefReady"]]

    objects: List[bytes] = []
    # Obj 1: Catalog, Obj 2: Pages, Obj 3: Font
    page_obj_ids = [4 + i * 2 for i in range(len(pages))]
    objects.append(b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")
    kids = " ".join(f"{pid} 0 R" for pid in page_obj_ids)
    objects.append(f"2 0 obj\n<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>\nendobj\n".encode("latin-1"))
    objects.append(b"3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n")

    for i, page_lines in enumerate(pages):
        pid = page_obj_ids[i]
        cid = pid + 1
        stream_parts = ["BT", "/F1 9.5 Tf", "13 TL", "48 748 Td"]
        for pl in page_lines:
            stream_parts.append(f"({_pdf_escape(pl)}) Tj")
            stream_parts.append("T*")
        stream_parts.append("ET")
        stream_bytes = "\n".join(stream_parts).encode("latin-1")
        objects.append(
            f"{pid} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Resources << /Font << /F1 3 0 R >> >> /Contents {cid} 0 R >>\nendobj\n".encode("latin-1")
        )
        objects.append(
            f"{cid} 0 obj\n<< /Length {len(stream_bytes)} >>\nstream\n".encode("latin-1")
            + stream_bytes
            + b"\nendstream\nendobj\n"
        )

    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f"xref\n0 {len(offsets)}\n".encode("latin-1"))
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
    out.extend(
        f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("latin-1")
    )
    return bytes(out)
