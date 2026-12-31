export const STATUS_META = {
  confirmed: {
    label: 'Confirmed',
    short: 'Confirmed',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    cardAccent: 'border-l-emerald-400/80',
    highlight: 'bg-emerald-500/15 border-b border-emerald-400 text-emerald-200',
    highlightActive: 'bg-emerald-500/30 border-b-2 border-emerald-300 text-emerald-100 ring-1 ring-emerald-400/50',
  },
  unclear: {
    label: 'Needs clarification',
    short: 'Unclear',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
    badge: 'bg-amber-500/15 text-amber-200 border-amber-500/30',
    cardAccent: 'border-l-amber-400/80',
    highlight: 'bg-amber-500/15 border-b border-dashed border-amber-400 text-amber-200',
    highlightActive: 'bg-amber-500/30 border-b-2 border-amber-300 text-amber-100 ring-1 ring-amber-400/50',
  },
  missing: {
    label: 'Missing info',
    short: 'Missing',
    dot: 'bg-rose-400',
    text: 'text-rose-300',
    badge: 'bg-rose-500/15 text-rose-200 border-rose-500/30',
    cardAccent: 'border-l-rose-400/80',
    highlight: 'bg-rose-500/15 border-b border-rose-400 text-rose-200',
    highlightActive: 'bg-rose-500/30 border-b-2 border-rose-300 text-rose-100 ring-1 ring-rose-400/50',
  },
}

export const PROJECT_STATUS_META = {
  needs_clarification: {
    label: 'Needs clarification',
    dot: 'bg-rose-400',
    badge: 'bg-rose-500/15 text-rose-200 border-rose-500/30',
  },
  in_review: {
    label: 'In review',
    dot: 'bg-amber-400',
    badge: 'bg-amber-500/15 text-amber-200 border-amber-500/30',
  },
  ready_to_confirm: {
    label: 'Ready to confirm',
    dot: 'bg-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
}

export const PRIORITY_META = {
  critical: {
    label: 'Critical',
    badge: 'bg-rose-500/15 text-rose-200 border-rose-500/30',
  },
  high: {
    label: 'High',
    badge: 'bg-amber-500/15 text-amber-200 border-amber-500/30',
  },
  medium: {
    label: 'Medium',
    badge: 'bg-sky-500/15 text-sky-200 border-sky-500/30',
  },
  low: {
    label: 'Low',
    badge: 'bg-white/[0.06] text-[#A7A7A7] border-[#333333]',
  },
}

export const SAMPLE_REQUESTS = [
  {
    label: 'SaaS Dashboard (conflicts & vague terms)',
    title: 'SalesPulse B2B SaaS MVP',
    client: 'Northstar Ops',
    text: `Hi team, we need a modern, premium, and simple B2B sales analytics dashboard ASAP.
Users should log in with Google SSO, manage team roles, and view live revenue funnels.
We also need Stripe subscriptions, HubSpot CRM sync, an admin panel, and a companion mobile app for iOS and Android.
Our internal marketing team will provide the brand kit and final dashboard copy. API access depends on HubSpot sandbox approval from IT.
We're on a tight budget right now and need to launch in 2 weeks before our investor demo.`,
  },
  {
    label: 'Online Store Redesign (subjective design terms)',
    title: 'Lumen Goods Storefront Redesign',
    client: 'Lumen Botanicals',
    text: `Looking to redesign our online store so it feels clean, sleek, and minimal while still looking premium.
We want customers to filter products easily, subscribe to monthly refills via Stripe, and track orders.
We'll send copy and photos later. Hopefully we can go live soon — maybe around 4 weeks or 8 weeks depending on cost.`,
  },
  {
    label: 'Clear Internal Portal (well-scoped example)',
    title: 'OpsDesk Ticket Triage Portal',
    client: 'Vertex Logistics',
    text: `We need an internal web portal for our 25 dispatch coordinators to triage shipment delay tickets.
Target budget is $18,000 fixed scope and target launch date is 2027-02-15.
Core requirements: email/password login with Admin and Coordinator roles, CSV import of daily shipments, searchable ticket table with SLA timers, and Slack webhook alerts.
Success metric: reduce average ticket assignment time by 30% within 60 days of launch.
Brand colors and copy will be supplied by our internal marketing lead next week.`,
  },
]
