import { v } from "convex/values"
import { internal } from "./_generated/api"
import { action, internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server"

const kindValidator = v.union(v.literal("lead"), v.literal("trial"), v.literal("activation"), v.literal("subscription"), v.literal("payment"), v.literal("cancellation"))
const scenarioValidator = v.union(v.literal("growth"), v.literal("lifecycle"), v.literal("churn-risk"))
const replayScenarioValidator = v.union(v.literal("growth"), v.literal("funnel-leak"), v.literal("churn-spike"), v.literal("win-back"))
type EventKind = "lead" | "trial" | "activation" | "subscription" | "payment" | "cancellation"
type Scenario = "growth" | "lifecycle" | "churn-risk"
type ReplayScenario = "growth" | "funnel-leak" | "churn-spike" | "win-back"
type Source = "stripe" | "ghl" | "admin"

const eventTypes: Record<EventKind, { source: Source; type: string }> = {
  lead: { source: "ghl", type: "contact.created" },
  trial: { source: "admin", type: "trial.started" },
  activation: { source: "admin", type: "customer.activated" },
  subscription: { source: "stripe", type: "customer.subscription.created" },
  payment: { source: "stripe", type: "invoice.payment_succeeded" },
  cancellation: { source: "stripe", type: "customer.subscription.deleted" },
}
const channels = ["self-serve", "sales-demo", "partners", "organic"]
const prices = [149, 299, 599]
const streamLifetimeMs = 15 * 60 * 1000
const replayDeliveryGapMs = 2000
const replayWeeks = [
  { key: "2026-W27", label: "Jun 29", monthKey: "2026-06", leads: 10, trials: 4, activated: 2, paid: 1, mrr: 1196, churned: 0 },
  { key: "2026-W28", label: "Jul 6", monthKey: "2026-07", leads: 12, trials: 5, activated: 3, paid: 2, mrr: 1345, churned: 0 },
  { key: "2026-W29", label: "Jul 13", monthKey: "2026-07", leads: 14, trials: 6, activated: 4, paid: 2, mrr: 1494, churned: 0 },
  { key: "2026-W30", label: "Jul 20", monthKey: "2026-07", leads: 16, trials: 7, activated: 4, paid: 3, mrr: 1793, churned: 0 },
  { key: "2026-W31", label: "Jul 27", monthKey: "2026-07", leads: 18, trials: 8, activated: 5, paid: 3, mrr: 1942, churned: 0 },
  { key: "2026-W32", label: "Aug 3", monthKey: "2026-08", leads: 20, trials: 9, activated: 6, paid: 4, mrr: 2241, churned: 0 },
  { key: "2026-W33", label: "Aug 10", monthKey: "2026-08", leads: 22, trials: 10, activated: 7, paid: 4, mrr: 2390, churned: 0 },
  { key: "2026-W34", label: "Aug 17", monthKey: "2026-08", leads: 24, trials: 11, activated: 7, paid: 5, mrr: 2690, churned: 0 },
  { key: "2026-W35", label: "Aug 24", monthKey: "2026-08", leads: 26, trials: 12, activated: 8, paid: 5, mrr: 2992, churned: 0 },
  { key: "2026-W36", label: "Aug 31", monthKey: "2026-08", leads: 28, trials: 13, activated: 9, paid: 6, mrr: 4190, churned: 0 },
  { key: "2026-W37", label: "Sep 7", monthKey: "2026-09", leads: 27, trials: 12, activated: 8, paid: 5, mrr: 3891, churned: 1 },
  { key: "2026-W38", label: "Sep 14", monthKey: "2026-09", leads: 30, trials: 14, activated: 10, paid: 7, mrr: 4489, churned: 0 },
  { key: "2026-W39", label: "Sep 21", monthKey: "2026-09", leads: 29, trials: 13, activated: 9, paid: 6, mrr: 4190, churned: 1 },
  { key: "2026-W40", label: "Sep 28", monthKey: "2026-09", leads: 33, trials: 15, activated: 11, paid: 8, mrr: 4788, churned: 0 },
]

function authorize(passcode: string) {
  const expected = process.env.MOCK_CONTROL_PASSCODE
  if (!expected || passcode !== expected) throw new Error("Invalid control passcode")
}

function randomItem<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)]
}

function eventId(source: Source) {
  return `evt_${source}_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`
}

function customerId() {
  return `cus_demo_${Math.random().toString(36).slice(2, 10)}`
}

type EventContext = { customerId?: string; channelKey?: string; mrr?: number; count?: number; monthKey?: string; weekKey?: string }

function buildEvent(kind: EventKind, context: EventContext = {}) {
  const definition = eventTypes[kind]
  const accountId = context.customerId ?? customerId()
  const channelKey = context.channelKey ?? randomItem(channels)
  const mrr = context.mrr ?? randomItem(prices)
  return {
    source: definition.source,
    event: {
      id: eventId(definition.source),
      type: definition.type,
      created: Date.now(),
      data: {
        customerId: accountId,
        email: `${accountId}@qdash-demo.test`,
        channelKey,
        monthKey: context.monthKey ?? "2026-08",
        weekKey: context.weekKey ?? "2026-W36",
        mrr,
        amount: mrr,
        count: context.count ?? 1,
        plan: mrr >= 599 ? "Enterprise" : mrr >= 299 ? "Pro" : "Basic",
        activationSignal: kind === "activation" ? randomItem(["seller_list_imported", "first_skip_trace", "drip_campaign_launched", "ai_call_completed"]) : undefined,
        opportunityStatus: kind === "lead" ? "open" : undefined,
      },
    },
  }
}

async function deliver(ctx: any, kind: EventKind, context?: EventContext) {
  const webhookOrigin = process.env.QDASH_WEBHOOK_URL?.replace(/\/$/, "")
  if (!webhookOrigin) throw new Error("QDASH_WEBHOOK_URL is not configured")
  const { source, event } = buildEvent(kind, context)
  let lastError = "Delivery failed"
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(`${webhookOrigin}/webhooks/${source}`, {
        method: "POST",
        headers: { "content-type": "application/json", "user-agent": "q-dash-convex-actions/1.0" },
        body: JSON.stringify(event),
      })
      if (!response.ok) throw new Error(`${response.status} ${await response.text()}`)
      const delivery = { providerEventId: event.id, source, type: event.type, customerId: event.data.customerId, status: "delivered" as const, attempts: attempt, statusCode: response.status, createdAt: Date.now() }
      await ctx.runMutation(internal.mockWebhooks.recordDelivery, delivery)
      return delivery
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempt - 1)))
    }
  }
  const delivery = { providerEventId: event.id, source, type: event.type, customerId: event.data.customerId, status: "failed" as const, attempts: 3, error: lastError, createdAt: Date.now() }
  await ctx.runMutation(internal.mockWebhooks.recordDelivery, delivery)
  return delivery
}

async function runScenario(ctx: any, scenario: Scenario) {
  const context = { customerId: customerId(), channelKey: randomItem(channels), mrr: randomItem(prices) }
  const kinds: EventKind[] = scenario === "churn-risk" ? ["subscription", "payment", "cancellation"] : scenario === "lifecycle" ? ["lead", "trial", "activation", "subscription", "payment"] : ["lead", "trial", "activation", "payment"]
  const deliveries = []
  for (const kind of kinds) deliveries.push(await deliver(ctx, kind, context))
  return deliveries
}

export const emit = action({
  args: { passcode: v.string(), kind: kindValidator },
  handler: async (ctx, { passcode, kind }) => {
    authorize(passcode)
    return await deliver(ctx, kind)
  },
})

export const validatePasscode = action({
  args: { passcode: v.string() },
  handler: async (_ctx, { passcode }) => {
    authorize(passcode)
    return true
  },
})

export const emitScenario = action({
  args: { passcode: v.string(), scenario: scenarioValidator },
  handler: async (ctx, { passcode, scenario }) => {
    authorize(passcode)
    return await runScenario(ctx, scenario)
  },
})

type ReplayCohort = {
  customerId: string
  channelKey: string
  mrr: number
  startWeek: number
  leads: number
  trials: number
  activated: number
  paid: number
}

type PlannedEvent = { kind: EventKind; context: EventContext; weekIndex: number }

const replayDetails: Record<ReplayScenario, { conversionTarget: number; churnTarget: number; insight: string }> = {
  growth: {
    conversionTarget: 34,
    churnTarget: 3,
    insight: "Fourteen weeks of cohort activity show healthy growth with realistic conversion and revenue variation.",
  },
  "funnel-leak": {
    conversionTarget: 34,
    churnTarget: 3,
    insight: "Trial volume is rising, but recent cohorts are failing to activate and convert into paid subscriptions.",
  },
  "churn-spike": {
    conversionTarget: 34,
    churnTarget: 3,
    insight: "A late cluster of cancellations is eroding active customers and recurring revenue despite a healthy acquisition funnel.",
  },
  "win-back": {
    conversionTarget: 34,
    churnTarget: 3,
    insight: "Targeted recovery activity is returning recently churned accounts to paid plans and restoring recurring revenue.",
  },
}

function addEvent(plan: PlannedEvent[], cohort: ReplayCohort, kind: EventKind, weekIndex: number, count: number, mrr = cohort.mrr) {
  if (count <= 0) return
  const week = replayWeeks[weekIndex]
  if (!week) throw new Error(`Scenario event falls outside the replay window: week ${weekIndex}`)
  plan.push({ kind, weekIndex, context: { customerId: cohort.customerId, channelKey: cohort.channelKey, mrr, count, monthKey: week.monthKey, weekKey: week.key } })
}

function addLifecycle(plan: PlannedEvent[], cohort: ReplayCohort) {
  addEvent(plan, cohort, "lead", cohort.startWeek, cohort.leads)
  addEvent(plan, cohort, "trial", cohort.startWeek, cohort.trials)
  addEvent(plan, cohort, "activation", cohort.startWeek + 1, cohort.activated)
  addEvent(plan, cohort, "subscription", cohort.startWeek + 3, cohort.paid)
  addEvent(plan, cohort, "payment", cohort.startWeek + 3, cohort.paid)
}

function buildReplayPlan(scenario: ReplayScenario) {
  const plan: PlannedEvent[] = []
  let cohorts: ReplayCohort[]

  if (scenario === "funnel-leak") {
    cohorts = [
      { customerId: customerId(), channelKey: "partners", mrr: 1196, startWeek: 0, leads: 20, trials: 10, activated: 7, paid: 4 },
      { customerId: customerId(), channelKey: "sales-demo", mrr: 1196, startWeek: 1, leads: 24, trials: 12, activated: 8, paid: 4 },
      { customerId: customerId(), channelKey: "self-serve", mrr: 897, startWeek: 2, leads: 28, trials: 14, activated: 8, paid: 3 },
      { customerId: customerId(), channelKey: "organic", mrr: 598, startWeek: 3, leads: 34, trials: 18, activated: 8, paid: 2 },
      { customerId: customerId(), channelKey: "self-serve", mrr: 598, startWeek: 5, leads: 40, trials: 22, activated: 7, paid: 2 },
      { customerId: customerId(), channelKey: "organic", mrr: 299, startWeek: 7, leads: 46, trials: 26, activated: 6, paid: 1 },
      { customerId: customerId(), channelKey: "self-serve", mrr: 299, startWeek: 9, leads: 52, trials: 30, activated: 5, paid: 1 },
      { customerId: customerId(), channelKey: "organic", mrr: 0, startWeek: 12, leads: 58, trials: 34, activated: 4, paid: 0 },
    ]
  } else if (scenario === "churn-spike") {
    cohorts = [
      { customerId: customerId(), channelKey: "self-serve", mrr: 1196, startWeek: 0, leads: 24, trials: 12, activated: 8, paid: 4 },
      { customerId: customerId(), channelKey: "partners", mrr: 1196, startWeek: 1, leads: 28, trials: 14, activated: 9, paid: 4 },
      { customerId: customerId(), channelKey: "sales-demo", mrr: 1495, startWeek: 2, leads: 30, trials: 15, activated: 10, paid: 5 },
      { customerId: customerId(), channelKey: "partners", mrr: 2396, startWeek: 3, leads: 36, trials: 18, activated: 12, paid: 4 },
      { customerId: customerId(), channelKey: "organic", mrr: 897, startWeek: 4, leads: 32, trials: 16, activated: 10, paid: 3 },
      { customerId: customerId(), channelKey: "self-serve", mrr: 1196, startWeek: 5, leads: 38, trials: 19, activated: 12, paid: 4 },
    ]
  } else if (scenario === "win-back") {
    cohorts = [
      { customerId: customerId(), channelKey: "self-serve", mrr: 897, startWeek: 0, leads: 18, trials: 8, activated: 6, paid: 3 },
      { customerId: customerId(), channelKey: "partners", mrr: 1196, startWeek: 1, leads: 22, trials: 10, activated: 7, paid: 4 },
      { customerId: customerId(), channelKey: "sales-demo", mrr: 1198, startWeek: 2, leads: 20, trials: 9, activated: 6, paid: 2 },
      { customerId: customerId(), channelKey: "self-serve", mrr: 897, startWeek: 3, leads: 24, trials: 11, activated: 7, paid: 3 },
      { customerId: customerId(), channelKey: "organic", mrr: 598, startWeek: 5, leads: 26, trials: 12, activated: 7, paid: 2 },
      { customerId: customerId(), channelKey: "partners", mrr: 1495, startWeek: 7, leads: 30, trials: 14, activated: 9, paid: 5 },
    ]
  } else {
    cohorts = [
      { customerId: customerId(), channelKey: "self-serve", mrr: 897, startWeek: 0, leads: 24, trials: 12, activated: 8, paid: 3 },
      { customerId: customerId(), channelKey: "partners", mrr: 1196, startWeek: 1, leads: 28, trials: 14, activated: 9, paid: 4 },
      { customerId: customerId(), channelKey: "self-serve", mrr: 897, startWeek: 2, leads: 26, trials: 13, activated: 8, paid: 3 },
      { customerId: customerId(), channelKey: "partners", mrr: 1495, startWeek: 3, leads: 32, trials: 16, activated: 11, paid: 5 },
      { customerId: customerId(), channelKey: "sales-demo", mrr: 1196, startWeek: 5, leads: 30, trials: 15, activated: 10, paid: 4 },
      { customerId: customerId(), channelKey: "sales-demo", mrr: 1794, startWeek: 7, leads: 36, trials: 18, activated: 12, paid: 6 },
      { customerId: customerId(), channelKey: "organic", mrr: 1495, startWeek: 9, leads: 34, trials: 17, activated: 11, paid: 5 },
      { customerId: customerId(), channelKey: "partners", mrr: 2093, startWeek: 10, leads: 40, trials: 20, activated: 13, paid: 7 },
    ]
  }

  for (const cohort of cohorts) addLifecycle(plan, cohort)

  if (scenario === "growth") {
    addEvent(plan, cohorts[0], "cancellation", 4, 2, 598)
    addEvent(plan, cohorts[1], "cancellation", 6, 1, 299)
    addEvent(plan, cohorts[2], "cancellation", 8, 1, 299)
  } else if (scenario === "churn-spike") {
    addEvent(plan, cohorts[0], "cancellation", 9, 1, 299)
    addEvent(plan, cohorts[1], "cancellation", 10, 2, 598)
    addEvent(plan, cohorts[2], "cancellation", 11, 3, 897)
    addEvent(plan, cohorts[3], "cancellation", 12, 2, 1198)
    addEvent(plan, cohorts[4], "cancellation", 13, 3, 897)
  } else if (scenario === "win-back") {
    const recoveries = [
      { cohort: cohorts[0], churnWeek: 7, recoveryWeek: 10, count: 2, mrr: 598 },
      { cohort: cohorts[1], churnWeek: 8, recoveryWeek: 12, count: 2, mrr: 598 },
      { cohort: cohorts[2], churnWeek: 9, recoveryWeek: 13, count: 1, mrr: 599 },
    ]
    for (const recovery of recoveries) {
      addEvent(plan, recovery.cohort, "cancellation", recovery.churnWeek, recovery.count, recovery.mrr)
      addEvent(plan, recovery.cohort, "subscription", recovery.recoveryWeek, recovery.count, recovery.mrr)
      addEvent(plan, recovery.cohort, "payment", recovery.recoveryWeek, recovery.count, recovery.mrr)
    }
  }

  return { plan: plan.sort((a, b) => a.weekIndex - b.weekIndex), customers: cohorts.length }
}

export const replayScenario = action({
  args: { passcode: v.string(), scenario: replayScenarioValidator },
  handler: async (ctx, { passcode, scenario }) => {
    authorize(passcode)
    await ctx.runMutation(internal.mockWebhooks.prepareScenarioReplay, { scenario })
    const { plan, customers } = buildReplayPlan(scenario)
    const generation = Date.now()
    await ctx.runMutation(internal.mockWebhooks.beginScenarioReplay, { generation, scenario, total: plan.length })
    const deliveries = []
    let stopped = false

    try {
      for (const [index, item] of plan.entries()) {
        const stream = await ctx.runQuery(internal.mockWebhooks.getStream, {})
        if (!stream?.running || stream.generation !== generation) {
          stopped = true
          break
        }
        deliveries.push(await deliver(ctx, item.kind, item.context))
        await ctx.runMutation(internal.mockWebhooks.markReplayProgress, { generation, progress: index + 1 })
        if (index < plan.length - 1) await new Promise((resolve) => setTimeout(resolve, replayDeliveryGapMs))
      }
    } finally {
      await ctx.runMutation(internal.mockWebhooks.finishScenarioReplay, { generation })
    }

    return {
      deliveries: deliveries.length,
      total: plan.length,
      failed: deliveries.filter((delivery) => delivery.status === "failed").length,
      weeks: replayWeeks.length,
      customers,
      stopped,
    }
  },
})

export const prepareScenarioReplay = internalMutation({
  args: { scenario: replayScenarioValidator },
  handler: async (ctx, { scenario }) => {
    for (const table of ["webhookEventPayloads", "webhookEvents", "mockDeliveries", "mockStream", "customers", "monthlyMetrics", "weeklyMetrics", "channelMetrics", "dataSources", "dashboardConfig"] as const) {
      for (const row of await ctx.db.query(table).collect()) await ctx.db.delete(row._id)
    }

    const now = Date.now()
    await ctx.db.insert("dashboardConfig", {
      key: "primary",
      conversionTarget: replayDetails[scenario].conversionTarget,
      activeCustomers: 0,
      priorActiveCustomers: 0,
      churnTarget: replayDetails[scenario].churnTarget,
      insight: replayDetails[scenario].insight,
      pipelineHealth: 100,
      updatedAt: now,
    })
    await ctx.db.insert("monthlyMetrics", { key: "2026-06", label: "Jun", leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0 })
    await ctx.db.insert("monthlyMetrics", { key: "2026-07", label: "Jul", leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0 })
    await ctx.db.insert("monthlyMetrics", { key: "2026-08", label: "Aug", leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0 })
    await ctx.db.insert("monthlyMetrics", { key: "2026-09", label: "Sep", leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0 })
    for (const { monthKey: _monthKey, ...week } of replayWeeks) {
      await ctx.db.insert("weeklyMetrics", { key: week.key, label: week.label, leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0, eventCount: 0 })
    }
    await ctx.db.insert("channelMetrics", { key: "self-serve", name: "Self-serve trial", leads: 0, trials: 0, paid: 0, mrr: 0, priorMrr: 0, color: "#008088" })
    await ctx.db.insert("channelMetrics", { key: "sales-demo", name: "Sales demo", leads: 0, trials: 0, paid: 0, mrr: 0, priorMrr: 0, color: "#183b47" })
    await ctx.db.insert("channelMetrics", { key: "partners", name: "Partner & community", leads: 0, trials: 0, paid: 0, mrr: 0, priorMrr: 0, color: "#e2a35d" })
    await ctx.db.insert("channelMetrics", { key: "organic", name: "Organic content", leads: 0, trials: 0, paid: 0, mrr: 0, priorMrr: 0, color: "#aabfbd" })
    await ctx.db.insert("dataSources", { key: "stripe", name: "Stripe", detail: "Payments & subscriptions", color: "#635bff", initial: "S", records: 0, status: "healthy", lastEventAt: now })
    await ctx.db.insert("dataSources", { key: "ghl", name: "GoHighLevel", detail: "Contacts & opportunities", color: "#31b26d", initial: "G", records: 0, status: "healthy", lastEventAt: now })
    await ctx.db.insert("dataSources", { key: "admin", name: "REsimpli Product", detail: "Lists, campaigns & AI activity", color: "#008088", initial: "R", records: 0, status: "healthy", lastEventAt: now })
  },
})

export const beginScenarioReplay = internalMutation({
  args: { generation: v.number(), scenario: replayScenarioValidator, total: v.number() },
  handler: async (ctx, { generation, scenario, total }) => {
    await ctx.db.insert("mockStream", { key: "primary", running: true, scenario, intervalMs: replayDeliveryGapMs, generation, progress: 0, total, expiresAt: generation + streamLifetimeMs })
  },
})

export const markReplayProgress = internalMutation({
  args: { generation: v.number(), progress: v.number() },
  handler: async (ctx, { generation, progress }) => {
    const stream = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    if (stream?.running && stream.generation === generation) await ctx.db.patch(stream._id, { progress, lastRunAt: Date.now() })
  },
})

export const finishScenarioReplay = internalMutation({
  args: { generation: v.number() },
  handler: async (ctx, { generation }) => {
    const stream = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    if (stream?.generation === generation) await ctx.db.patch(stream._id, { running: false })
  },
})

export const startStream = mutation({
  args: { passcode: v.string(), scenario: scenarioValidator, intervalMs: v.number() },
  handler: async (ctx, { passcode, scenario, intervalMs }) => {
    authorize(passcode)
    const current = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    const generation = Date.now()
    const stream = {
      key: "primary",
      running: true,
      scenario,
      intervalMs: Math.max(3000, Math.min(60_000, intervalMs)),
      generation,
      expiresAt: generation + streamLifetimeMs,
    }
    if (current) await ctx.db.replace(current._id, stream)
    else await ctx.db.insert("mockStream", stream)
    await ctx.scheduler.runAfter(0, internal.mockWebhooks.runScheduled, { generation })
  },
})

export const stopStream = mutation({
  args: { passcode: v.string() },
  handler: async (ctx, { passcode }) => {
    authorize(passcode)
    const current = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    if (current) await ctx.db.patch(current._id, { running: false, generation: Date.now() })
  },
})

export const status = query({
  args: {},
  handler: async (ctx) => {
    const stream = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    const deliveries = await ctx.db.query("mockDeliveries").withIndex("by_created_at").order("desc").take(20)
    const running = Boolean(stream?.running && stream.expiresAt && stream.expiresAt > Date.now())
    return { running, intervalMs: stream?.intervalMs ?? replayDeliveryGapMs, scenario: stream?.scenario ?? "growth", progress: stream?.progress ?? 0, total: stream?.total ?? 43, deliveries }
  },
})

export const getStream = internalQuery({
  args: {},
  handler: async (ctx) => await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique(),
})

export const recordDelivery = internalMutation({
  args: { providerEventId: v.string(), source: v.union(v.literal("stripe"), v.literal("ghl"), v.literal("admin")), type: v.string(), customerId: v.string(), status: v.union(v.literal("delivered"), v.literal("failed")), attempts: v.number(), statusCode: v.optional(v.number()), error: v.optional(v.string()), createdAt: v.number() },
  handler: async (ctx, delivery) => { await ctx.db.insert("mockDeliveries", delivery) },
})

export const markRun = internalMutation({
  args: { generation: v.number() },
  handler: async (ctx, { generation }) => {
    const stream = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    if (stream?.running && stream.generation === generation) await ctx.db.patch(stream._id, { lastRunAt: Date.now() })
  },
})

export const stopExpiredStream = internalMutation({
  args: { generation: v.number() },
  handler: async (ctx, { generation }) => {
    const stream = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    if (stream?.running && stream.generation === generation) {
      await ctx.db.patch(stream._id, { running: false })
    }
  },
})

export const runScheduled = internalAction({
  args: { generation: v.number() },
  handler: async (ctx, { generation }) => {
    const stream = await ctx.runQuery(internal.mockWebhooks.getStream, {})
    if (!stream?.running || stream.generation !== generation) return
    if (!stream.expiresAt || stream.expiresAt <= Date.now()) {
      await ctx.runMutation(internal.mockWebhooks.stopExpiredStream, { generation })
      return
    }
    if (stream.scenario !== "growth" && stream.scenario !== "lifecycle" && stream.scenario !== "churn-risk") return
    await runScenario(ctx, stream.scenario)
    await ctx.runMutation(internal.mockWebhooks.markRun, { generation })
    const current = await ctx.runQuery(internal.mockWebhooks.getStream, {})
    if (current?.running && current.generation === generation) {
      await ctx.scheduler.runAfter(current.intervalMs, internal.mockWebhooks.runScheduled, { generation })
    }
  },
})
