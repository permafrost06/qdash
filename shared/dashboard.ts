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

export type WeeklyMetric = MonthlyMetric & {
  eventCount: number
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
  weeks: WeeklyMetric[]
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
    insight: "Accounts that import a seller list and launch a campaign in week one convert 2.4× better.",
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
  weeks: [
    { key: "2026-W27", label: "Jun 29", leads: 10, trials: 4, activated: 2, paid: 1, mrr: 1196, churned: 0, eventCount: 1 },
    { key: "2026-W28", label: "Jul 6", leads: 12, trials: 5, activated: 3, paid: 2, mrr: 1345, churned: 0, eventCount: 1 },
    { key: "2026-W29", label: "Jul 13", leads: 14, trials: 6, activated: 4, paid: 2, mrr: 1494, churned: 0, eventCount: 1 },
    { key: "2026-W30", label: "Jul 20", leads: 16, trials: 7, activated: 4, paid: 3, mrr: 1793, churned: 0, eventCount: 1 },
    { key: "2026-W31", label: "Jul 27", leads: 18, trials: 8, activated: 5, paid: 3, mrr: 1942, churned: 0, eventCount: 1 },
    { key: "2026-W32", label: "Aug 3", leads: 20, trials: 9, activated: 6, paid: 4, mrr: 2241, churned: 0, eventCount: 1 },
    { key: "2026-W33", label: "Aug 10", leads: 22, trials: 10, activated: 7, paid: 4, mrr: 2390, churned: 0, eventCount: 1 },
    { key: "2026-W34", label: "Aug 17", leads: 24, trials: 11, activated: 7, paid: 5, mrr: 2690, churned: 0, eventCount: 1 },
    { key: "2026-W35", label: "Aug 24", leads: 26, trials: 12, activated: 8, paid: 5, mrr: 2992, churned: 0, eventCount: 1 },
    { key: "2026-W36", label: "Aug 31", leads: 28, trials: 13, activated: 9, paid: 6, mrr: 4190, churned: 0, eventCount: 1 },
    { key: "2026-W37", label: "Sep 7", leads: 27, trials: 12, activated: 8, paid: 5, mrr: 3891, churned: 1, eventCount: 1 },
    { key: "2026-W38", label: "Sep 14", leads: 30, trials: 14, activated: 10, paid: 7, mrr: 4489, churned: 0, eventCount: 1 },
    { key: "2026-W39", label: "Sep 21", leads: 29, trials: 13, activated: 9, paid: 6, mrr: 4190, churned: 1, eventCount: 1 },
    { key: "2026-W40", label: "Sep 28", leads: 33, trials: 15, activated: 11, paid: 8, mrr: 4788, churned: 0, eventCount: 1 },
  ],
  channels: [
    { key: "self-serve", name: "Self-serve trial", leads: 1426, trials: 842, paid: 352, mrr: 48290, priorMrr: 42960, color: "#008088" },
    { key: "sales-demo", name: "Sales demo", leads: 938, trials: 579, paid: 227, mrr: 34810, priorMrr: 32200, color: "#183b47" },
    { key: "partners", name: "Partner & community", leads: 711, trials: 426, paid: 160, mrr: 25640, priorMrr: 24510, color: "#e2a35d" },
    { key: "organic", name: "Organic content", leads: 765, trials: 301, paid: 88, mrr: 18720, priorMrr: 19260, color: "#aabfbd" },
  ],
  sources: [
    { key: "stripe", name: "Stripe", detail: "Payments & subscriptions", color: "#635bff", initial: "S", records: 48200, status: "healthy", lastEventAt: now - 32_000 },
    { key: "ghl", name: "GoHighLevel", detail: "Contacts & opportunities", color: "#31b26d", initial: "G", records: 92800, status: "healthy", lastEventAt: now - 60_000 },
    { key: "admin", name: "REsimpli Product", detail: "Lists, campaigns & AI activity", color: "#008088", initial: "R", records: 1_200_000, status: "healthy", lastEventAt: now - 18_000 },
  ],
}

export const defaultAccounts = [
  { externalId: "acct_atlanta_01", unifiedId: "qd_cus_01J9ATL7K4", stripeId: "cus_R5pATL8vLm", ghlId: "ghl_c_8x2at91", adminId: "usr_10482", name: "Maria Chen", company: "Peach State Homes", plan: "Pro", email: "maria@peachstatehomes.test", channelKey: "self-serve", state: "paid" as const, mrr: 299 },
  { externalId: "acct_tampa_02", unifiedId: "qd_cus_01J9TMP2Q8", stripeId: "cus_R5pTMP2aKq", ghlId: "ghl_c_3pt70de", adminId: "usr_10519", name: "James Wilson", company: "Suncoast Buyers", plan: "Pro", email: "james@suncoastbuyers.test", channelKey: "sales-demo", state: "activated" as const, mrr: 0 },
  { externalId: "acct_dallas_03", unifiedId: "qd_cus_01J9DAL8N2", ghlId: "ghl_c_9dk41qs", adminId: "usr_10607", name: "Kevin Brooks", company: "Lone Star Invest", plan: "Trial", email: "kevin@lonestarinvest.test", channelKey: "partners", state: "trial" as const, mrr: 0 },
  { externalId: "acct_phoenix_04", unifiedId: "qd_cus_01J9PHX3M6", ghlId: "ghl_c_7vb22mn", name: "Sarah Patel", company: "Desert Door", email: "sarah@desertdoor.test", channelKey: "organic", state: "lead" as const, mrr: 0 },
  { externalId: "acct_charlotte_05", unifiedId: "qd_cus_01J9CLT5H1", stripeId: "cus_R5pCLT7cJz", ghlId: "ghl_c_2mw65jk", adminId: "usr_10731", name: "Olivia Reed", company: "Queen City REI", plan: "Scale", email: "operations@queencityrei.test", channelKey: "sales-demo", state: "paid" as const, mrr: 599 },
  { externalId: "acct_columbus_06", unifiedId: "qd_cus_01J9CMH6T9", stripeId: "cus_R5pCMH9eVx", ghlId: "ghl_c_5rc14tw", adminId: "usr_10804", name: "Mike Turner", company: "Buckeye Home Offers", plan: "Basic", email: "mike@buckeyehomeoffers.test", channelKey: "self-serve", state: "churned" as const, mrr: 0 },
]
