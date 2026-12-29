// Bespoke Editorial Palette: Warm Obsidian + Burnished Copper (#E07A5F) + Royal Amethyst (#A78BFA).
// Semantic Statuses: Sage (#34D399) = Confirmed, Gold (#F59E0B) = Unclear, Crimson (#F43F5E) = Missing.

export const STATUS_META = {
  confirmed: {
    label: 'Confirmed',
    short: 'CONFIRMED',
    dot: 'bg-[#34D399]',
    text: 'text-[#34D399]',
    badge: 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/30',
    border: 'border-[#34D399]/40',
    highlight: 'bg-[#34D399]/12 border-b border-[#34D399] text-[#F5F3EF]',
    highlightActive: 'bg-[#34D399]/25 border-b-2 border-[#34D399] text-white',
  },
  unclear: {
    label: 'Unclear',
    short: 'UNCLEAR',
    dot: 'bg-[#F59E0B]',
    text: 'text-[#F59E0B]',
    badge: 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30',
    border: 'border-[#F59E0B]/40',
    highlight: 'bg-[#F59E0B]/10 underline decoration-wavy decoration-[#F59E0B]/85 underline-offset-4 text-[#F5F3EF]',
    highlightActive: 'bg-[#F59E0B]/25 underline decoration-wavy decoration-[#F59E0B] underline-offset-4 text-white',
  },
  missing: {
    label: 'Missing',
    short: 'MISSING',
    dot: 'bg-[#F43F5E]',
    text: 'text-[#F43F5E]',
    badge: 'bg-[#F43F5E]/10 text-[#F43F5E] border-[#F43F5E]/30',
    border: 'border-[#F43F5E]/40',
    highlight: 'bg-[#F43F5E]/12 border-b border-[#F43F5E] text-[#F5F3EF]',
    highlightActive: 'bg-[#F43F5E]/25 border-b-2 border-[#F43F5E] text-white',
  },
}

export const PROJECT_STATUS_META = {
  needs_clarification: {
    label: 'Needs Clarification',
    dot: 'bg-[#F43F5E]',
    text: 'text-[#F43F5E]',
  },
  in_review: {
    label: 'In Review',
    dot: 'bg-[#F59E0B]',
    text: 'text-[#F59E0B]',
  },
  ready_to_confirm: {
    label: 'Ready to Confirm',
    dot: 'bg-[#34D399]',
    text: 'text-[#34D399]',
  },
}

export const PRIORITY_META = {
  critical: {
    label: 'CRITICAL',
    badge: 'bg-[#F43F5E]/10 text-[#F43F5E] border-[#F43F5E]/30',
  },
  high: {
    label: 'HIGH',
    badge: 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30',
  },
  medium: {
    label: 'MEDIUM',
    badge: 'bg-[#A78BFA]/10 text-[#A78BFA] border-[#A78BFA]/30',
  },
  low: {
    label: 'LOW',
    badge: 'bg-[#1A1821] text-[#9E99A8] border-[#24212C]',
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
