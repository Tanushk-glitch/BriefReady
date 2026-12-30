export const STATUS_META = {
  confirmed: {
    label: 'Confirmed',
    short: 'Confirmed',
    dot: 'bg-[#348A67]',
    text: 'text-[#1E5640]',
    badge: 'bg-[#EEF8F3] text-[#1E5640] border-[#B6E0CC]',
    cardAccent: 'border-l-[#80C9A8]',
    highlight: 'bg-[#E3F4EC] border-b-2 border-[#4CA17E] text-[#164230]',
    highlightActive: 'bg-[#CDEBDD] border-b-2 border-[#2D7858] text-[#113526] ring-1 ring-[#4CA17E]/40',
  },
  unclear: {
    label: 'Needs clarification',
    short: 'Unclear',
    dot: 'bg-[#D97A52]',
    text: 'text-[#7C3A20]',
    badge: 'bg-[#FFF1EA] text-[#7C3A20] border-[#F7C5AE]',
    cardAccent: 'border-l-[#F5B091]',
    highlight: 'bg-[#FFF1EA] border-b-2 border-dashed border-[#D97A52] text-[#5F2914]',
    highlightActive: 'bg-[#FFD5C2] border-b-2 border-[#C4623B] text-[#4C1F0E] ring-1 ring-[#D97A52]/40',
  },
  missing: {
    label: 'Missing info',
    short: 'Missing',
    dot: 'bg-[#C95C84]',
    text: 'text-[#7D2949]',
    badge: 'bg-[#FDF0F5] text-[#7D2949] border-[#F0B4CA]',
    cardAccent: 'border-l-[#E493B2]',
    highlight: 'bg-[#FDF0F5] border-b-2 border-[#C95C84] text-[#611D38]',
    highlightActive: 'bg-[#F4BBD0] border-b-2 border-[#B0456E] text-[#4C152B] ring-1 ring-[#C95C84]/40',
  },
}

export const PROJECT_STATUS_META = {
  needs_clarification: {
    label: 'Needs clarification',
    dot: 'bg-[#C95C84]',
    badge: 'bg-[#FDF0F5] text-[#7D2949] border-[#F0B4CA]',
  },
  in_review: {
    label: 'In review',
    dot: 'bg-[#D97A52]',
    badge: 'bg-[#FFF1EA] text-[#7C3A20] border-[#F7C5AE]',
  },
  ready_to_confirm: {
    label: 'Ready to confirm',
    dot: 'bg-[#348A67]',
    badge: 'bg-[#EEF8F3] text-[#1E5640] border-[#B6E0CC]',
  },
}

export const PRIORITY_META = {
  critical: {
    label: 'Critical',
    badge: 'bg-[#FDF0F5] text-[#7D2949] border-[#F0B4CA]',
  },
  high: {
    label: 'High',
    badge: 'bg-[#FFF1EA] text-[#7C3A20] border-[#F7C5AE]',
  },
  medium: {
    label: 'Medium',
    badge: 'bg-[#EFF5FD] text-[#254A7C] border-[#C4D8F6]',
  },
  low: {
    label: 'Low',
    badge: 'bg-[#F4EFFC] text-[#4A317A] border-[#DCCCF5]',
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
