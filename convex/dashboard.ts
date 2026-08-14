import { v } from "convex/values"
import { defaultAccounts, defaultDashboardData } from "../shared/dashboard"
import { internalMutation, mutation, query } from "./_generated/server"
import { internal } from "./_generated/api"

const configValidator = v.object({
  key: v.literal("primary"),
  conversionTarget: v.number(),
  activeCustomers: v.number(),
  priorActiveCustomers: v.number(),
  churnTarget: v.number(),
  insight: v.string(),
  pipelineHealth: v.number(),
  updatedAt: v.number(),
})

const monthValidator = v.object({
  key: v.string(), label: v.string(), leads: v.number(), trials: v.number(), activated: v.number(), paid: v.number(), mrr: v.number(), churned: v.number(),
})

const weekValidator = v.object({
  key: v.string(), label: v.string(), leads: v.number(), trials: v.number(), activated: v.number(), paid: v.number(), mrr: v.number(), churned: v.number(), eventCount: v.number(),
})

const channelValidator = v.object({
  key: v.string(), name: v.string(), leads: v.number(), trials: v.number(), paid: v.number(), mrr: v.number(), priorMrr: v.number(), color: v.string(),
})

const sourceValidator = v.object({
  key: v.union(v.literal("stripe"), v.literal("ghl"), v.literal("admin")), name: v.string(), detail: v.string(), color: v.string(), initial: v.string(), records: v.number(), status: v.union(v.literal("healthy"), v.literal("delayed"), v.literal("offline")), lastEventAt: v.number(),
})

const assertPasscode = (passcode: string) => {
  const expected = process.env.DEMO_EDITOR_PASSCODE
  if (!expected || passcode !== expected) throw new Error("Invalid editor passcode")
}

const validateData = (data: typeof defaultDashboardData) => {
  const numbers = [data.config.conversionTarget, data.config.activeCustomers, data.config.priorActiveCustomers, data.config.churnTarget, data.config.pipelineHealth]
  for (const month of data.months) numbers.push(month.leads, month.trials, month.activated, month.paid, month.mrr, month.churned)
  for (const week of data.weeks) numbers.push(week.leads, week.trials, week.activated, week.paid, week.mrr, week.churned)
  for (const channel of data.channels) numbers.push(channel.leads, channel.trials, channel.paid, channel.mrr, channel.priorMrr)
  for (const source of data.sources) numbers.push(source.records)
  if (numbers.some((number) => !Number.isFinite(number) || number < 0)) throw new Error("Values must be non-negative numbers")
  if (data.config.conversionTarget > 100 || data.config.churnTarget > 100 || data.config.pipelineHealth > 100) throw new Error("Percentages cannot exceed 100")
  if (data.months.some((month) => month.paid > month.activated || month.activated > month.trials || month.trials > month.leads)) throw new Error("Monthly funnel counts must follow leads ≥ trials ≥ activated ≥ paid")
  if (data.weeks.some((week) => week.paid > week.activated || week.activated > week.trials || week.trials > week.leads)) throw new Error("Weekly funnel counts must follow leads ≥ trials ≥ activated ≥ paid")
  if (data.channels.some((channel) => channel.paid > channel.trials || channel.trials > channel.leads)) throw new Error("Channel counts must follow leads ≥ trials ≥ paid")
}

async function replaceTable(ctx: any, table: "monthlyMetrics" | "weeklyMetrics" | "channelMetrics" | "dataSources", rows: any[]) {
  const existing = await ctx.db.query(table).collect()
  for (const row of existing) await ctx.db.delete(row._id)
  for (const row of rows) await ctx.db.insert(table, row)
}

async function writeDashboard(ctx: any, data: typeof defaultDashboardData) {
  const configs = await ctx.db.query("dashboardConfig").collect()
  for (const config of configs) await ctx.db.delete(config._id)
  await ctx.db.insert("dashboardConfig", { ...data.config, updatedAt: Date.now() })
  await replaceTable(ctx, "monthlyMetrics", data.months)
  await replaceTable(ctx, "weeklyMetrics", data.weeks)
  await replaceTable(ctx, "channelMetrics", data.channels)
  await replaceTable(ctx, "dataSources", data.sources)
}

async function seedAccounts(ctx: any) {
  const now = Date.now()
  for (const [index, account] of defaultAccounts.entries()) {
    const existing = await ctx.db.query("customers").withIndex("by_external_id", (q: any) => q.eq("externalId", account.externalId)).unique()
    if (existing) await ctx.db.patch(existing._id, account)
    else await ctx.db.insert("customers", { ...account, updatedAt: now - index * 3_600_000 })
  }
}

async function seedDemoEvents(ctx: any) {
  const now = Date.now()
  const events = [
    { providerEventId: "evt_demo_stripe_02", source: "stripe" as const, type: "invoice.payment_succeeded", payload: { customerId: "acct_atlanta_01", stripeCustomerId: "cus_R5pATL8vLm", amount: 299, currency: "usd", normalizedState: "paid" }, receivedAt: now - 42_000 },
    { providerEventId: "evt_demo_admin_02", source: "admin" as const, type: "customer.activated", payload: { customerId: "acct_tampa_02", activationEvent: "campaign.launched", normalizedState: "activated" }, receivedAt: now - 96_000 },
    { providerEventId: "evt_demo_ghl_02", source: "ghl" as const, type: "opportunity.status_changed", payload: { customerId: "acct_dallas_03", pipelineStage: "Trial booked", channelKey: "partners" }, receivedAt: now - 154_000 },
    { providerEventId: "evt_demo_stripe_01", source: "stripe" as const, type: "customer.subscription.created", payload: { customerId: "acct_charlotte_05", plan: "pro", mrr: 599 }, receivedAt: now - 238_000 },
    { providerEventId: "evt_demo_admin_01", source: "admin" as const, type: "trial.started", payload: { customerId: "acct_dallas_03", plan: "trial", channelKey: "partners" }, receivedAt: now - 312_000 },
    { providerEventId: "evt_demo_ghl_01", source: "ghl" as const, type: "contact.created", payload: { customerId: "acct_phoenix_04", channelKey: "organic", attribution: "content" }, receivedAt: now - 421_000 },
    { providerEventId: "evt_demo_atlanta_payment", source: "stripe" as const, type: "invoice.payment_succeeded", payload: { customerId: "acct_atlanta_01", stripeCustomerId: "cus_R5pATL8vLm", amount: 299, currency: "usd", normalizedState: "paid" }, receivedAt: now - 2 * 86_400_000 },
    { providerEventId: "evt_demo_atlanta_subscription", source: "stripe" as const, type: "customer.subscription.created", payload: { customerId: "acct_atlanta_01", stripeCustomerId: "cus_R5pATL8vLm", plan: "Pro", mrr: 299, normalizedState: "subscription" }, receivedAt: now - 4 * 86_400_000 },
    { providerEventId: "evt_demo_atlanta_activation", source: "admin" as const, type: "customer.activated", payload: { customerId: "acct_atlanta_01", adminId: "usr_10482", activationEvent: "seller_list_imported", normalizedState: "activated" }, receivedAt: now - 6 * 86_400_000 },
    { providerEventId: "evt_demo_atlanta_trial", source: "admin" as const, type: "trial.started", payload: { customerId: "acct_atlanta_01", adminId: "usr_10482", plan: "Pro trial", normalizedState: "trial" }, receivedAt: now - 8 * 86_400_000 },
    { providerEventId: "evt_demo_atlanta_lead", source: "ghl" as const, type: "contact.created", payload: { customerId: "acct_atlanta_01", ghlContactId: "ghl_c_8x2at91", attribution: "Google paid search", normalizedState: "lead" }, receivedAt: now - 11 * 86_400_000 },
    { providerEventId: "evt_demo_columbus_cancel", source: "stripe" as const, type: "customer.subscription.deleted", payload: { customerId: "acct_columbus_06", stripeCustomerId: "cus_R5pCMH9eVx", mrr: 149, cancellationReason: "Too expensive", normalizedState: "churned" }, receivedAt: now - 2 * 86_400_000 },
    { providerEventId: "evt_demo_columbus_paid", source: "stripe" as const, type: "invoice.payment_succeeded", payload: { customerId: "acct_columbus_06", stripeCustomerId: "cus_R5pCMH9eVx", amount: 149, normalizedState: "paid" }, receivedAt: now - 32 * 86_400_000 },
    { providerEventId: "evt_demo_columbus_trial", source: "admin" as const, type: "trial.started", payload: { customerId: "acct_columbus_06", adminId: "usr_10804", normalizedState: "trial" }, receivedAt: now - 40 * 86_400_000 },
  ]

  for (const event of events) {
    const existing = await ctx.db.query("webhookEvents").withIndex("by_provider_event_id", (q: any) => q.eq("providerEventId", event.providerEventId)).unique()
    if (existing) {
      if (!existing.customerId) await ctx.db.patch(existing._id, { customerId: String(event.payload.customerId) })
      continue
    }
    const eventId = await ctx.db.insert("webhookEvents", {
      providerEventId: event.providerEventId,
      customerId: String(event.payload.customerId),
      source: event.source,
      type: event.type,
      status: "processed",
      receivedAt: event.receivedAt,
      processedAt: event.receivedAt + 180,
    })
    await ctx.db.insert("webhookEventPayloads", { eventId, payload: event.payload })
  }

  for (const sourceKey of ["stripe", "ghl", "admin"] as const) {
    const source = await ctx.db.query("dataSources").withIndex("by_key", (q: any) => q.eq("key", sourceKey)).unique()
    const latestEvent = events.find((event) => event.source === sourceKey)
    if (source && latestEvent) await ctx.db.patch(source._id, { lastEventAt: latestEvent.receivedAt })
  }
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    const config = await ctx.db.query("dashboardConfig").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    if (!config) return null
    const [months, weeks, channels, sources] = await Promise.all([
      ctx.db.query("monthlyMetrics").collect(),
      ctx.db.query("weeklyMetrics").collect(),
      ctx.db.query("channelMetrics").collect(),
      ctx.db.query("dataSources").collect(),
    ])
    return {
      config: { key: "primary" as const, conversionTarget: config.conversionTarget, activeCustomers: config.activeCustomers, priorActiveCustomers: config.priorActiveCustomers, churnTarget: config.churnTarget, insight: config.insight, pipelineHealth: config.pipelineHealth, updatedAt: config.updatedAt },
      months: months.map(({ _id, _creationTime, ...row }) => row).sort((a, b) => a.key.localeCompare(b.key)),
      weeks: weeks.map(({ _id, _creationTime, ...row }) => ({ ...row, eventCount: row.eventCount ?? 1 })).sort((a, b) => a.key.localeCompare(b.key)),
      channels: channels.map(({ _id, _creationTime, ...row }) => row),
      sources: sources.map(({ _id, _creationTime, ...row }) => row),
    }
  },
})

export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("dashboardConfig").first()
    if (!existing) await writeDashboard(ctx, defaultDashboardData)
    await seedAccounts(ctx)
    await seedDemoEvents(ctx)
    return !existing
  },
})

export const save = mutation({
  args: { passcode: v.string(), data: v.object({ config: configValidator, months: v.array(monthValidator), weeks: v.array(weekValidator), channels: v.array(channelValidator), sources: v.array(sourceValidator) }) },
  handler: async (ctx, { passcode, data }) => {
    assertPasscode(passcode)
    validateData(data)
    await writeDashboard(ctx, data)
  },
})

export const reset = mutation({
  args: { passcode: v.string() },
  handler: async (ctx, { passcode }) => {
    assertPasscode(passcode)
    await writeDashboard(ctx, defaultDashboardData)
    const stream = await ctx.db.query("mockStream").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    if (stream) await ctx.db.patch(stream._id, { running: false, generation: Date.now() })
    await ctx.scheduler.runAfter(0, internal.dashboard.clearDemoData, {})
  },
})

export const clearDemoData = internalMutation({
  args: {},
  handler: async (ctx) => {
    let hasMore = false
    for (const table of ["customers", "webhookEvents", "webhookEventPayloads", "mockDeliveries"] as const) {
      const rows = await ctx.db.query(table).take(500)
      for (const row of rows) await ctx.db.delete(row._id)
      if (rows.length === 500) hasMore = true
    }
    if (hasMore) await ctx.scheduler.runAfter(0, internal.dashboard.clearDemoData, {})
    else {
      await seedAccounts(ctx)
      await seedDemoEvents(ctx)
    }
  },
})

export const recentEvents = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit = 12 }) => {
    const events = await ctx.db.query("webhookEvents").withIndex("by_received_at").order("desc").take(Math.max(0, Math.min(Math.floor(limit), 50)))
    return events.map(({ payload: _payload, ...event }) => event)
  },
})

export const eventPayload = query({
  args: { eventId: v.id("webhookEvents") },
  handler: async (ctx, { eventId }) => {
    const stored = await ctx.db.query("webhookEventPayloads").withIndex("by_event_id", (q) => q.eq("eventId", eventId)).unique()
    if (stored) return stored.payload

    // Payloads from before the metadata split still live on the event document.
    return (await ctx.db.get(eventId))?.payload
  },
})

export const customers = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit = 100 }) => {
    return await ctx.db.query("customers").withIndex("by_updated_at").order("desc").take(Math.max(0, Math.min(Math.floor(limit), 250)))
  },
})

export const customerDetail = query({
  args: { customerId: v.id("customers") },
  handler: async (ctx, { customerId }) => {
    const customer = await ctx.db.get(customerId)
    if (!customer) return null

    const ids = new Set([
      customer.externalId,
      customer.unifiedId,
      customer.stripeId,
      customer.ghlId,
      customer.adminId,
    ].filter((id): id is string => Boolean(id)))
    let events = await ctx.db.query("webhookEvents").withIndex("by_customer_id_received_at", (q) => q.eq("customerId", customer.externalId)).order("desc").take(100)
    if (events.length === 0) {
      // Events written before customer indexing are still discoverable during migration.
      events = await ctx.db.query("webhookEvents").withIndex("by_received_at").order("desc").take(250)
    }
    const timeline = []

    for (const event of events) {
      const stored = await ctx.db.query("webhookEventPayloads").withIndex("by_event_id", (q) => q.eq("eventId", event._id)).unique()
      const payload = stored?.payload as Record<string, unknown> | undefined
      if (!payload) continue
      const eventIds = [payload.customerId, payload.unifiedCustomerId, payload.stripeCustomerId, payload.ghlContactId, payload.adminId]
      if (!eventIds.some((id) => typeof id === "string" && ids.has(id))) continue
      timeline.push({
        _id: event._id,
        source: event.source,
        type: event.type,
        status: event.status,
        receivedAt: event.receivedAt,
        payload,
      })
    }

    return { customer, timeline }
  },
})
