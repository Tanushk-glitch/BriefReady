export function getEffectiveStatus(req) {
  return req.manual_override || req.ai_status || 'unclear'
}

export function formatShortDate(iso) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  } catch {
    return ''
  }
}

export function formatDateTime(iso) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back to execCommand below
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

/**
 * Slices raw client request text into ordered plain + highlighted segments
 * using exact non-overlapping character offsets from requirement spans and
 * vague-term flags.
 */
export function buildHighlightSegments(rawText, requirements = [], vagueTerms = []) {
  if (!rawText) return []

  const candidates = []

  for (const req of requirements) {
    if (req.span && req.span.start_char >= 0 && req.span.end_char > req.span.start_char) {
      candidates.push({
        start: req.span.start_char,
        end: Math.min(rawText.length, req.span.end_char),
        status: getEffectiveStatus(req),
        reqId: req.id,
        label: req.title,
        priority: 1,
        kind: 'requirement',
      })
    }
  }

  for (const vt of vagueTerms) {
    if (typeof vt.start_char === 'number' && typeof vt.end_char === 'number' && vt.end_char > vt.start_char) {
      candidates.push({
        start: vt.start_char,
        end: Math.min(rawText.length, vt.end_char),
        status: 'unclear',
        reqId: null,
        vagueId: vt.id,
        label: `Vague term: "${vt.term}" — ${vt.reason}`,
        priority: 2,
        kind: 'vague',
      })
    }
  }

  // Sort by start ascending, then shorter/higher priority first for crisp rendering
  candidates.sort((a, b) => a.start - b.start || (a.end - a.start) - (b.end - b.start))

  const accepted = []
  let cursor = 0
  for (const cand of candidates) {
    if (cand.start >= cursor && cand.end <= rawText.length) {
      accepted.push(cand)
      cursor = cand.end
    }
  }

  const segments = []
  let pos = 0
  for (const seg of accepted) {
    if (seg.start > pos) {
      segments.push({ text: rawText.slice(pos, seg.start), highlighted: false })
    }
    segments.push({
      text: rawText.slice(seg.start, seg.end),
      highlighted: true,
      ...seg,
    })
    pos = seg.end
  }
  if (pos < rawText.length) {
    segments.push({ text: rawText.slice(pos), highlighted: false })
  }
  return segments
}
