import { v } from "convex/values"
import { internal } from "./_generated/api"
import { action, internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server"

const kindValidator = v.union(v.literal("lead"), v.literal("trial"), v.literal("activation"), v.literal("subscription"), v.literal("payment"), v.literal("cancellation"))
const scenarioValidator = v.union(v.literal("growth"), v.literal("lifecycle"), v.literal("churn-risk"))
type EventKind = "lead" | "trial" | "activation" | "subscription" | "payment" | "cancellation"
type Scenario = "growth" | "lifecycle" | "churn-risk"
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

function buildEvent(kind: EventKind, context: { customerId?: string; channelKey?: string; mrr?: number } = {}) {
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
        monthKey: "2026-08",
        mrr,
        amount: mrr,
        plan: mrr >= 599 ? "Enterprise" : mrr >= 299 ? "Pro" : "Basic",
        activationSignal: kind === "activation" ? randomItem(["seller_list_imported", "first_skip_trace", "drip_campaign_launched", "ai_call_completed"]) : undefined,
        opportunityStatus: kind === "lead" ? "open" : undefined,
      },
    },
  }
}

async function deliver(ctx: any, kind: EventKind, context?: { customerId?: string; channelKey?: string; mrr?: number }) {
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
  args: { passcode: v.string() },
  handler: async (ctx, { passcode }) => {
    authorize(passcode)
    const stream = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    const deliveries = await ctx.db.query("mockDeliveries").withIndex("by_created_at").order("desc").take(20)
    const running = Boolean(stream?.running && stream.expiresAt && stream.expiresAt > Date.now())
    return { running, intervalMs: stream?.intervalMs ?? 5000, scenario: stream?.scenario ?? "growth", deliveries }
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
    await runScenario(ctx, stream.scenario)
    await ctx.runMutation(internal.mockWebhooks.markRun, { generation })
    const current = await ctx.runQuery(internal.mockWebhooks.getStream, {})
    if (current?.running && current.generation === generation) {
      await ctx.scheduler.runAfter(current.intervalMs, internal.mockWebhooks.runScheduled, { generation })
    }
  },
})
