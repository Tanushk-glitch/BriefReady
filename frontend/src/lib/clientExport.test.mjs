import assert from 'node:assert/strict'
import test from 'node:test'
import { createApiClient } from './api.js'
import { buildBriefMarkdown, exportProjectWithFallback } from './clientExport.js'

const SAMPLE_PROJECT = {
  id: 'proj_abc123',
  title: 'PulseFit Studio App',
  client_name: 'PulseFit',
  status: 'needs_clarification',
  current_version: 2,
  completeness: {
    label: 'Heuristic Completeness (indicative)',
    score_pct: 55,
    confirmed_count: 2,
    unclear_count: 1,
    missing_count: 2,
    disclaimer: 'Indicative only.',
  },
  brief: {
    executive_summary: 'Mobile-friendly class booking MVP.',
    target_audience: 'Members and trainers',
    timeline_summary: 'To be confirmed',
    budget_summary: 'To be confirmed',
  },
  requirements: [
    {
      id: 'req_1',
      title: 'Stripe Payments',
      ai_status: 'confirmed',
      summary: 'Accept class membership fees via Stripe.',
      source_quote: 'accept Stripe payments for memberships',
      impact_note: 'May require webhook verification.',
    },
  ],
  risks: [
    {
      title: 'Tight Timeline',
      severity: 'high',
      description: 'ASAP paired with payment integration.',
      evidence_quotes: ['ASAP', 'Stripe'],
      impact_note: 'Could delay launch.',
    },
  ],
  clarification_questions: [
    {
      priority: 'critical',
      question: 'Which launch date is firm for PulseFit?',
      rationale: 'No date specified.',
      answered: false,
    },
  ],
  deliverables: [
    { title: 'Stripe Checkout Flow', category: 'Integration', completed: false, description: 'Wire checkout.' },
  ],
  raw_request: 'We need a fitness app that can accept Stripe payments for memberships ASAP.',
}

test('createApiClient exposes exportProject and downloadExport alias', () => {
  const client = createApiClient({})
  assert.equal(typeof client.exportProject, 'function')
  assert.equal(typeof client.downloadExport, 'function')
})

test('exportProjectWithFallback uses backend api.exportProject first when available', async () => {
  let calledWith = null
  const mockApi = {
    async exportProject(id, format, title) {
      calledWith = { id, format, title }
      return 'pulsefit-studio-app.pdf'
    },
  }
  const result = await exportProjectWithFallback({
    api: mockApi,
    project: SAMPLE_PROJECT,
    format: 'pdf',
  })
  assert.deepEqual(calledWith, {
    id: 'proj_abc123',
    format: 'pdf',
    title: 'PulseFit Studio App',
  })
  assert.equal(result.mode, 'backend')
  assert.equal(result.filename, 'pulsefit-studio-app.pdf')
})

test('exportProjectWithFallback falls back cleanly to print when api.exportProject is missing or errors', async () => {
  let printed = false
  const missingResult = await exportProjectWithFallback({
    api: {},
    project: SAMPLE_PROJECT,
    format: 'pdf',
    deps: {
      printBrief: () => {
        printed = true
        return true
      },
    },
  })
  assert.equal(printed, true)
  assert.equal(missingResult.mode, 'fallback')
  assert.equal(missingResult.fallbackType, 'print')

  const failingApi = {
    async exportProject() {
      throw new Error('Backend 502 Bad Gateway')
    },
  }
  let mdSaved = null
  const blockedPrintResult = await exportProjectWithFallback({
    api: failingApi,
    project: SAMPLE_PROJECT,
    format: 'pdf',
    deps: {
      printBrief: () => false,
      downloadMarkdown: (p) => {
        mdSaved = `${p.id}.md`
        return mdSaved
      },
    },
  })
  assert.equal(mdSaved, 'proj_abc123.md')
  assert.equal(blockedPrintResult.mode, 'fallback')
  assert.equal(blockedPrintResult.fallbackType, 'markdown')
})

test('buildBriefMarkdown includes title, verbatim source quote, open questions, and deliverables', () => {
  const md = buildBriefMarkdown(SAMPLE_PROJECT)
  assert.match(md, /# PulseFit Studio App/)
  assert.match(md, /accept Stripe payments for memberships/)
  assert.match(md, /Which launch date is firm for PulseFit\?/)
  assert.match(md, /Stripe Checkout Flow/)
})
