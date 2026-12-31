export function getEffectiveStatus(req) {
  return req.manual_override || req.ai_status || 'unclear'
}

export function validateGithubRepoUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim()
  if (!trimmed) return { valid: true, empty: true, slug: '', error: '' }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'github.com') {
      return {
        valid: false,
        empty: false,
        slug: '',
        error: 'Only public https://github.com/<owner>/<repo> URLs are supported.',
      }
    }
    const parts = parsed.pathname.split('/').filter(Boolean)
    if (parts.length < 2) {
      return {
        valid: false,
        empty: false,
        slug: '',
        error: 'URL must include both owner and repository name.',
      }
    }
    const owner = parts[0]
    const repo = parts[1].endsWith('.git') ? parts[1].slice(0, -4) : parts[1]
    if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) {
      return {
        valid: false,
        empty: false,
        slug: '',
        error: 'Invalid GitHub owner or repository name.',
      }
    }
    return { valid: true, empty: false, slug: `${owner}/${repo}`, error: '' }
  } catch {
    return {
      valid: false,
      empty: false,
      slug: '',
      error: 'Enter a valid URL starting with https://github.com/',
    }
  }
}

export function formatShortDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return ''
  }
}

export function formatDateTime(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString(undefined, {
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
    // fallback below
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
 * Splits raw client request text into ordered plain + highlighted segments.
 * Unlike a naive non-overlapping pass, this preserves nested vague-term highlights
 * INSIDE longer requirement spans so ambiguous words are always visible.
 */
export function buildHighlightSegments(rawText, requirements = [], vagueTerms = []) {
  if (!rawText) return []

  const reqSpans = []
  for (const req of requirements) {
    if (req.span && req.span.start_char >= 0 && req.span.end_char > req.span.start_char) {
      reqSpans.push({
        start: req.span.start_char,
        end: Math.min(rawText.length, req.span.end_char),
        status: getEffectiveStatus(req),
        reqId: req.id,
        label: req.title,
      })
    }
  }
  reqSpans.sort((a, b) => a.start - b.start || (a.end - a.start) - (b.end - b.start))

  // Deduplicate overlapping requirement spans cleanly
  const cleanReqs = []
  let cursor = 0
  for (const r of reqSpans) {
    if (r.start >= cursor && r.end <= rawText.length) {
      cleanReqs.push(r)
      cursor = r.end
    }
  }

  // Gather character-level vague term markers
  const vagueRanges = []
  for (const vt of vagueTerms) {
    if (typeof vt.start_char === 'number' && typeof vt.end_char === 'number' && vt.end_char > vt.start_char) {
      vagueRanges.push({
        start: Math.max(0, vt.start_char),
        end: Math.min(rawText.length, vt.end_char),
        term: vt.term,
        reason: vt.reason,
        vagueId: vt.id,
      })
    }
  }

  // Collect all unique boundary points across requirements and vague terms
  const points = new Set([0, rawText.length])
  for (const r of cleanReqs) {
    points.add(r.start)
    points.add(r.end)
  }
  for (const v of vagueRanges) {
    points.add(v.start)
    points.add(v.end)
  }
  const sortedPoints = Array.from(points).sort((a, b) => a - b)

  const segments = []
  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i]
    const end = sortedPoints[i + 1]
    if (end <= start) continue

    const req = cleanReqs.find((r) => r.start <= start && r.end >= end) || null
    const vague = vagueRanges.find((v) => v.start <= start && v.end >= end) || null
    const text = rawText.slice(start, end)

    if (!req && !vague) {
      segments.push({ text, highlighted: false })
    } else {
      segments.push({
        text,
        highlighted: true,
        status: req ? req.status : 'unclear',
        reqId: req ? req.reqId : null,
        vagueTerm: vague ? vague.term : null,
        label: vague
          ? `Vague phrase "${vague.term}": ${vague.reason}`
          : req.label,
      })
    }
  }
  return segments
}
