export type MonthlyMetric = {
  key: string
  label: string
  leads: number
  trials: number
  activated: number
  paid: number
  mrr: number
  churned: number
}

export type ChannelMetric = {
  key: string
  name: string
  leads: number
  trials: number
  paid: number
  mrr: number
  priorMrr: number
  color: string
}

export type DataSource = {
  key: "stripe" | "ghl" | "admin"
  name: string
  detail: string
  color: string
  initial: string
  records: number
  status: "healthy" | "delayed" | "offline"
  lastEventAt: number
}

export type DashboardConfig = {
  key: "primary"
  conversionTarget: number
  activeCustomers: number
  priorActiveCustomers: number
  churnTarget: number
  insight: string
  pipelineHealth: number
  updatedAt: number
}

export type EditableDashboardData = {
  config: DashboardConfig
  months: MonthlyMetric[]
  channels: ChannelMetric[]
  sources: DataSource[]
}

const now = Date.now()

export const defaultDashboardData: EditableDashboardData = {
  config: {
    key: "primary",
    conversionTarget: 34,
    activeCustomers: 1842,
    priorActiveCustomers: 1736,
    churnTarget: 3,
    insight: "Activation to paid improved after the onboarding update.",
    pipelineHealth: 99.9,
    updatedAt: now,
  },
  months: [
    { key: "2025-09", label: "Sep", leads: 2540, trials: 395, activated: 224, paid: 107, mrr: 79200, churned: 29 },
    { key: "2025-10", label: "Oct", leads: 2690, trials: 411, activated: 239, paid: 118, mrr: 82300, churned: 31 },
    { key: "2025-11", label: "Nov", leads: 2810, trials: 438, activated: 251, paid: 132, mrr: 87100, churned: 30 },
    { key: "2025-12", label: "Dec", leads: 2780, trials: 446, activated: 258, paid: 131, mrr: 91400, churned: 32 },
    { key: "2026-01", label: "Jan", leads: 2910, trials: 465, activated: 273, paid: 143, mrr: 96200, churned: 31 },
    { key: "2026-02", label: "Feb", leads: 3050, trials: 473, activated: 281, paid: 147, mrr: 101800, churned: 33 },
    { key: "2026-03", label: "Mar", leads: 3180, trials: 482, activated: 286, paid: 153, mrr: 105900, churned: 34 },
    { key: "2026-04", label: "Apr", leads: 3290, trials: 514, activated: 307, paid: 171, mrr: 109600, churned: 35 },
    { key: "2026-05", label: "May", leads: 3410, trials: 537, activated: 316, paid: 175, mrr: 112900, churned: 38 },
    { key: "2026-06", label: "Jun", leads: 3520, trials: 561, activated: 338, paid: 200, mrr: 115800, churned: 36 },
    { key: "2026-07", label: "Jul", leads: 3680, trials: 598, activated: 361, paid: 221, mrr: 117580, churned: 41 },
    { key: "2026-08", label: "Aug", leads: 3840, trials: 631, activated: 402, paid: 242, mrr: 127460, churned: 50 },
  ],
  channels: [
    { key: "paid-social", name: "Paid social", leads: 1426, trials: 842, paid: 352, mrr: 48290, priorMrr: 42960, color: "#ff6b4a" },
    { key: "organic", name: "Organic search", leads: 938, trials: 579, paid: 227, mrr: 34810, priorMrr: 32200, color: "#19364c" },
    { key: "referral", name: "Partner referral", leads: 711, trials: 426, paid: 160, mrr: 25640, priorMrr: 24510, color: "#e4a05d" },
    { key: "outbound", name: "Outbound", leads: 765, trials: 301, paid: 88, mrr: 18720, priorMrr: 19260, color: "#bac4c1" },
  ],
  sources: [
    { key: "stripe", name: "Stripe", detail: "Payments & subscriptions", color: "#635bff", initial: "S", records: 48200, status: "healthy", lastEventAt: now - 32_000 },
    { key: "ghl", name: "GoHighLevel", detail: "Contacts & opportunities", color: "#31b26d", initial: "G", records: 92800, status: "healthy", lastEventAt: now - 60_000 },
    { key: "admin", name: "Admin Panel", detail: "Product activity", color: "#172838", initial: "A", records: 1_200_000, status: "healthy", lastEventAt: now - 18_000 },
  ],
}
