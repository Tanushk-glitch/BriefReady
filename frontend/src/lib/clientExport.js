function slugifyTitle(title) {
  return (
    String(title || 'briefready-brief')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'briefready-brief'
  )
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function buildBriefMarkdown(project) {
  const lines = []
  const c = project?.completeness || {}
  const brief = project?.brief || {}
  const requirements = project?.requirements || []
  const risks = project?.risks || []
  const questions = project?.clarification_questions || []
  const deliverables = project?.deliverables || []

  lines.push(`# ${project?.title || 'Untitled Project Brief'}`)
  lines.push('')
  lines.push('> **BriefReady** — *Clarity Before Commitment.*')
  if (project?.client_name) {
    lines.push(`> **Client:** ${project.client_name}`)
  }
  lines.push(
    `> **Version:** v${project?.current_version ?? 1} | **Status:** ${String(
      project?.status || 'needs_clarification'
    ).replace(/_/g, ' ')}`
  )
  if (typeof c.score_pct === 'number') {
    lines.push(
      `> **${c.label || 'Heuristic Completeness (indicative)'}:** ${c.score_pct}% (Confirmed: ${
        c.confirmed_count ?? 0
      }, Unclear: ${c.unclear_count ?? 0}, Missing: ${c.missing_count ?? 0})`
    )
  }
  if (c.disclaimer) {
    lines.push('')
    lines.push(`*${c.disclaimer}*`)
  }

  lines.push('')
  lines.push('## 1. Project Brief Summary')
  lines.push('')
  lines.push(brief.executive_summary || '_No executive summary recorded._')
  lines.push('')

  const summaryFields = [
    ['Objectives', brief.objectives],
    ['Confirmed Scope', brief.scope_summary],
    ['Target Audience', brief.target_audience],
    ['Timeline', brief.timeline_summary],
    ['Budget', brief.budget_summary],
    ['Technical Notes', brief.technical_notes],
    ['Responsibilities', brief.responsibilities],
    ['Dependencies', brief.dependencies],
    ['Constraints & Assumptions', brief.constraints_and_assumptions],
    ['Out of Scope', brief.out_of_scope],
  ]
  for (const [label, value] of summaryFields) {
    if (value) {
      lines.push(`- **${label}:** ${value}`)
    }
  }

  if (risks.length > 0) {
    lines.push('')
    lines.push('## 2. Risk & Contradiction Alerts')
    lines.push('')
    for (const risk of risks) {
      lines.push(`### [${String(risk.severity || 'medium').toUpperCase()}] ${risk.title}`)
      lines.push(risk.description || '')
      if (Array.isArray(risk.evidence_quotes) && risk.evidence_quotes.length > 0) {
        lines.push(`- **Evidence:** ${risk.evidence_quotes.map((q) => `\`${q}\``).join(', ')}`)
      }
      if (risk.impact_note) {
        lines.push(`- **Potential Impact:** ${risk.impact_note}`)
      }
      lines.push('')
    }
  }

  lines.push('')
  lines.push('## 3. Evidence-Backed Requirements Matrix')
  lines.push('')
  for (const req of requirements) {
    const eff = String(req.manual_override || req.ai_status || 'unclear').toUpperCase()
    const overrideNote = req.manual_override
      ? ` *(Overridden from AI: \`${String(req.ai_status || '').toUpperCase()}\`)*`
      : ''
    lines.push(`### [${eff}] ${req.title}${overrideNote}`)
    lines.push(`- **Summary:** ${req.summary || ''}`)
    lines.push(
      req.source_quote
        ? `> **Source Quote:** "${req.source_quote}"`
        : '> **Source Quote:** _Not specified in original client request._'
    )
    if (req.uncertainty_reason) {
      lines.push(`- **Uncertainty Reason:** ${req.uncertainty_reason}`)
    }
    if (req.impact_note) {
      lines.push(`- **Impact Note:** ${req.impact_note}`)
    }
    lines.push('')
  }

  lines.push('## 4. Prioritised Clarification Questions')
  lines.push('')
  if (questions.length > 0) {
    questions.forEach((q, idx) => {
      const box = q.answered ? '[x]' : '[ ]'
      lines.push(`${idx + 1}. ${box} **[${String(q.priority || 'medium').toUpperCase()}]** ${q.question}`)
      if (q.rationale) lines.push(`   - *Why it matters:* ${q.rationale}`)
      if (q.answer_note) lines.push(`   - *Client answer:* ${q.answer_note}`)
    })
  } else {
    lines.push('_No open clarification questions._')
  }

  lines.push('')
  lines.push('## 5. Deliverables Checklist')
  lines.push('')
  for (const d of deliverables) {
    const box = d.completed ? 'x' : ' '
    lines.push(`- [${box}] **${d.title}** *(${d.category || 'Core'})* — ${d.description || ''}`)
  }

  if (project?.raw_request) {
    lines.push('')
    lines.push('## Appendix: Original Client Request (Verbatim)')
    lines.push('')
    lines.push('```text')
    lines.push(String(project.raw_request).trim())
    lines.push('```')
  }

  lines.push('')
  return lines.join('\n')
}

function triggerBlobDownload(content, mimeType, filename) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  return filename
}

export function downloadClientMarkdown(project) {
  const filename = `${slugifyTitle(project?.title)}.md`
  const md = buildBriefMarkdown(project)
  return triggerBlobDownload(md, 'text/markdown; charset=utf-8', filename)
}

export function downloadClientJson(project) {
  const filename = `${slugifyTitle(project?.title)}.json`
  return triggerBlobDownload(
    JSON.stringify(project, null, 2),
    'application/json; charset=utf-8',
    filename
  )
}

function buildPrintableBriefHtml(project) {
  const c = project?.completeness || {}
  const brief = project?.brief || {}
  const reqs = project?.requirements || []
  const risks = project?.risks || []
  const questions = project?.clarification_questions || []
  const deliverables = project?.deliverables || []

  const reqHtml = reqs
    .map((req) => {
      const eff = String(req.manual_override || req.ai_status || 'unclear').toUpperCase()
      const cls =
        eff === 'CONFIRMED' ? 'confirmed' : eff === 'MISSING' ? 'missing' : 'unclear'
      const override = req.manual_override
        ? ` <span class="muted">(AI was ${escapeHtml(String(req.ai_status || '').toUpperCase())})</span>`
        : ''
      return `
        <div class="item">
          <div><span class="badge ${cls}">${escapeHtml(eff)}</span> <strong>${escapeHtml(req.title)}</strong>${override}</div>
          <p class="quote">${
            req.source_quote
              ? `&ldquo;${escapeHtml(req.source_quote)}&rdquo;`
              : 'Not specified in original client request.'
          }</p>
          ${req.uncertainty_reason ? `<p class="muted"><strong>Uncertainty:</strong> ${escapeHtml(req.uncertainty_reason)}</p>` : ''}
          ${req.impact_note ? `<p class="muted"><strong>Impact:</strong> ${escapeHtml(req.impact_note)}</p>` : ''}
        </div>`
    })
    .join('')

  const riskHtml = risks
    .map(
      (r) => `
      <div class="item">
        <div><span class="badge missing">${escapeHtml(String(r.severity || 'medium').toUpperCase())}</span> <strong>${escapeHtml(r.title)}</strong></div>
        <p>${escapeHtml(r.description)}</p>
        ${r.impact_note ? `<p class="muted">${escapeHtml(r.impact_note)}</p>` : ''}
      </div>`
    )
    .join('')

  const questionHtml = questions
    .map(
      (q, i) => `
      <li>
        <strong>[${escapeHtml(String(q.priority || 'medium').toUpperCase())}]</strong>
        ${escapeHtml(q.question)}
        ${q.answer_note ? `<div class="muted">Answer: ${escapeHtml(q.answer_note)}</div>` : ''}
      </li>`
    )
    .join('')

  const delHtml = deliverables
    .map(
      (d) =>
        `<li>${d.completed ? '&#9745;' : '&#9744;'} <strong>${escapeHtml(d.title)}</strong> (${escapeHtml(d.category || 'Core')})</li>`
    )
    .join('')

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(project?.title || 'BriefReady Project Brief')}</title>
    <style>
      body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #111827; max-width: 820px; margin: 28px auto; padding: 0 20px; line-height: 1.48; font-size: 13px; }
      h1 { margin: 0 0 4px; font-size: 22px; }
      h2 { margin: 22px 0 8px; font-size: 15px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
      .meta { color: #475569; font-size: 12px; margin-bottom: 12px; }
      .muted { color: #475569; font-size: 12px; margin: 3px 0; }
      .item { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; break-inside: avoid; }
      .quote { font-style: italic; color: #1e293b; margin: 4px 0; padding-left: 10px; border-left: 2px solid #94a3b8; }
      .badge { display: inline-block; font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 4px; margin-right: 4px; }
      .confirmed { background: #d1fae5; color: #065f46; }
      .unclear { background: #fef3c7; color: #92400e; }
      .missing { background: #ffe4e6; color: #9f1239; }
      pre { background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px; border-radius: 6px; white-space: pre-wrap; font-size: 12px; }
      @media print { body { margin: 0; max-width: none; } }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(project?.title || 'Untitled Project Brief')}</h1>
    <div class="meta">
      BriefReady — Clarity Before Commitment.
      ${project?.client_name ? ` · Client: ${escapeHtml(project.client_name)}` : ''}
      · v${escapeHtml(project?.current_version ?? 1)}
      ${typeof c.score_pct === 'number' ? ` · ${escapeHtml(c.label || 'Heuristic Completeness (indicative)')}: ${c.score_pct}%` : ''}
    </div>
    ${c.disclaimer ? `<p class="muted"><em>${escapeHtml(c.disclaimer)}</em></p>` : ''}

    <h2>1. Project Brief Summary</h2>
    <p>${escapeHtml(brief.executive_summary || 'No executive summary recorded.')}</p>
    <p><strong>Target Audience:</strong> ${escapeHtml(brief.target_audience || 'To be confirmed')}</p>
    <p><strong>Timeline:</strong> ${escapeHtml(brief.timeline_summary || 'To be confirmed')}</p>
    <p><strong>Budget:</strong> ${escapeHtml(brief.budget_summary || 'To be confirmed')}</p>
    <p><strong>Technical Notes:</strong> ${escapeHtml(brief.technical_notes || 'Not specified')}</p>
    <p><strong>Constraints &amp; Assumptions:</strong> ${escapeHtml(brief.constraints_and_assumptions || 'None documented')}</p>
    <p><strong>Out of Scope:</strong> ${escapeHtml(brief.out_of_scope || 'To be agreed')}</p>

    ${risks.length > 0 ? `<h2>2. Risk &amp; Contradiction Alerts</h2>${riskHtml}` : ''}

    <h2>3. Evidence-Backed Requirements Matrix</h2>
    ${reqHtml || '<p class="muted">No extracted requirements.</p>'}

    <h2>4. Prioritised Clarification Questions</h2>
    ${questions.length > 0 ? `<ol>${questionHtml}</ol>` : '<p class="muted">No open clarification questions.</p>'}

    <h2>5. Deliverables Checklist</h2>
    ${deliverables.length > 0 ? `<ul>${delHtml}</ul>` : '<p class="muted">No deliverables listed.</p>'}

    <h2>Appendix: Original Client Request</h2>
    <pre>${escapeHtml(project?.raw_request || '')}</pre>
  </body>
</html>`
}

export function printProjectBrief(project) {
  if (typeof window === 'undefined' || typeof window.open !== 'function') {
    return false
  }
  const win = window.open('', '_blank', 'width=920,height=720')
  if (!win || !win.document) {
    return false
  }
  win.document.open()
  win.document.write(buildPrintableBriefHtml(project))
  win.document.close()
  win.focus()
  if (typeof win.print === 'function') {
    win.print()
  }
  return true
}

/**
 * Resilient export orchestrator:
 * 1. Tries backend `api.exportProject` (or legacy `api.downloadExport`) with auth headers.
 * 2. If missing or failing, falls back cleanly to printable PDF (`window.print()`)
 *    or client-side Markdown download so export never throws a runtime crash.
 */
export async function exportProjectWithFallback({
  api,
  project,
  format = 'pdf',
  deps = {},
}) {
  const normalizedFormat = format === 'markdown' ? 'markdown' : 'pdf'
  const exportFn =
    typeof api?.exportProject === 'function'
      ? api.exportProject
      : typeof api?.downloadExport === 'function'
        ? api.downloadExport
        : null

  let backendError = null
  if (exportFn) {
    try {
      const filename = await exportFn.call(api, project.id, normalizedFormat, project.title)
      return {
        mode: 'backend',
        filename: filename || `${slugifyTitle(project?.title)}.${normalizedFormat === 'pdf' ? 'pdf' : 'md'}`,
        message: `Downloaded ${
          filename || `${slugifyTitle(project?.title)}.${normalizedFormat === 'pdf' ? 'pdf' : 'md'}`
        }`,
      }
    } catch (err) {
      backendError = err
    }
  } else {
    backendError = new Error('Server export helper unavailable')
  }

  const downloadMd = deps.downloadMarkdown || downloadClientMarkdown
  const downloadJson = deps.downloadJson || downloadClientJson
  const printBrief = deps.printBrief || printProjectBrief

  if (normalizedFormat === 'markdown') {
    const filename = downloadMd(project)
    return {
      mode: 'fallback',
      fallbackType: 'markdown',
      filename,
      reason: backendError?.message,
      message: `Server export unavailable — saved local Markdown copy (${filename})`,
    }
  }

  const printed = printBrief(project)
  if (printed) {
    return {
      mode: 'fallback',
      fallbackType: 'print',
      filename: `${slugifyTitle(project?.title)}.pdf`,
      reason: backendError?.message,
      message: 'Server PDF unavailable — opened print-ready brief (choose "Save as PDF")',
    }
  }

  try {
    const filename = downloadMd(project)
    return {
      mode: 'fallback',
      fallbackType: 'markdown',
      filename,
      reason: backendError?.message,
      message: `Server PDF unavailable and print blocked — downloaded ${filename} instead`,
    }
  } catch {
    const filename = downloadJson(project)
    return {
      mode: 'fallback',
      fallbackType: 'json',
      filename,
      reason: backendError?.message,
      message: `Export fallback saved JSON snapshot (${filename})`,
    }
  }
}
