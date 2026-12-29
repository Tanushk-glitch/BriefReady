// Strict consistent status palette across the entire BriefReady workspace.
// Emerald = Confirmed, Amber = Unclear, Rose = Missing / To Be Confirmed.

export const STATUS_META = {
  confirmed: {
    label: 'Confirmed',
    short: 'CONFIRMED',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    border: 'border-emerald-500/30',
    highlight: 'bg-emerald-500/20 border-b-2 border-emerald-400 text-emerald-100',
    highlightActive: 'bg-emerald-500/35 border-b-2 border-emerald-300 text-white ring-1 ring-emerald-400/60',
  },
  unclear: {
    label: 'Unclear',
    short: 'UNCLEAR',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    border: 'border-amber-500/30',
    highlight: 'bg-amber-500/20 border-b-2 border-amber-400 text-amber-100',
    highlightActive: 'bg-amber-500/35 border-b-2 border-amber-300 text-white ring-1 ring-amber-400/60',
  },
  missing: {
    label: 'Missing / TBC',
    short: 'MISSING',
    dot: 'bg-rose-400',
    text: 'text-rose-300',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    border: 'border-rose-500/30',
    highlight: 'bg-rose-500/20 border-b-2 border-rose-400 text-rose-100',
    highlightActive: 'bg-rose-500/35 border-b-2 border-rose-300 text-white ring-1 ring-rose-400/60',
  },
}

export const PROJECT_STATUS_META = {
  needs_clarification: {
    label: 'Needs Clarification',
    dot: 'bg-rose-400',
    text: 'text-rose-300',
  },
  in_review: {
    label: 'In Review',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
  },
  ready_to_confirm: {
    label: 'Ready to Confirm',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
  },
}

export const PRIORITY_META = {
  critical: {
    label: 'Critical',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  },
  high: {
    label: 'High',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  medium: {
    label: 'Medium',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  low: {
    label: 'Low',
    badge: 'bg-slate-700/60 text-slate-300 border-slate-600/50',
  },
}

export const SAMPLE_REQUESTS = [
  {
    label: 'SaaS Dashboard (Contradictions)',
    title: 'SalesPulse B2B SaaS MVP',
    client: 'Northstar Ops',
    text: `Hi team, we need a modern, premium, and simple B2B sales analytics dashboard ASAP.
Users should log in with Google SSO, manage team roles, and view live revenue funnels.
We also need Stripe subscriptions, HubSpot CRM sync, an admin panel, and a companion mobile app for iOS and Android.
We're on a tight budget right now and need to launch in 2 weeks before our investor demo.`,
  },
  {
    label: 'E-commerce Redesign (Vague Terms)',
    title: 'Lumen Goods Storefront Redesign',
    client: 'Lumen Botanicals',
    text: `Looking to redesign our online store so it feels clean, sleek, and minimal while still looking premium.
We want customers to filter products easily, subscribe to monthly refills via Stripe, and track orders.
We'll send copy and photos later. Hopefully we can go live soon — maybe around 4 weeks or 8 weeks depending on cost.`,
  },
  {
    label: 'Well-Scoped Internal Tool',
    title: 'OpsDesk Ticket Triage Portal',
    client: 'Vertex Logistics',
    text: `We need an internal web portal for our 25 dispatch coordinators to triage shipment delay tickets.
Target budget is $18,000 fixed scope and target launch date is 2027-02-15.
Core requirements: email/password login with Admin and Coordinator roles, CSV import of daily shipments, searchable ticket table with SLA timers, and Slack webhook alerts.
Success metric: reduce average ticket assignment time by 30% within 60 days of launch.
Brand colors and copy will be supplied by our internal marketing lead next week.`,
  },
]
