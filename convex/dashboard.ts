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
  for (const channel of data.channels) numbers.push(channel.leads, channel.trials, channel.paid, channel.mrr, channel.priorMrr)
  for (const source of data.sources) numbers.push(source.records)
  if (numbers.some((number) => !Number.isFinite(number) || number < 0)) throw new Error("Values must be non-negative numbers")
  if (data.config.conversionTarget > 100 || data.config.churnTarget > 100 || data.config.pipelineHealth > 100) throw new Error("Percentages cannot exceed 100")
  if (data.months.some((month) => month.paid > month.activated || month.activated > month.trials || month.trials > month.leads)) throw new Error("Monthly funnel counts must follow leads ≥ trials ≥ activated ≥ paid")
  if (data.channels.some((channel) => channel.paid > channel.trials || channel.trials > channel.leads)) throw new Error("Channel counts must follow leads ≥ trials ≥ paid")
}

async function replaceTable(ctx: any, table: "monthlyMetrics" | "channelMetrics" | "dataSources", rows: any[]) {
  const existing = await ctx.db.query(table).collect()
  for (const row of existing) await ctx.db.delete(row._id)
  for (const row of rows) await ctx.db.insert(table, row)
}

async function writeDashboard(ctx: any, data: typeof defaultDashboardData) {
  const configs = await ctx.db.query("dashboardConfig").collect()
  for (const config of configs) await ctx.db.delete(config._id)
  await ctx.db.insert("dashboardConfig", { ...data.config, updatedAt: Date.now() })
  await replaceTable(ctx, "monthlyMetrics", data.months)
  await replaceTable(ctx, "channelMetrics", data.channels)
  await replaceTable(ctx, "dataSources", data.sources)
}

async function seedAccounts(ctx: any) {
  const now = Date.now()
  for (const [index, account] of defaultAccounts.entries()) {
    await ctx.db.insert("customers", { ...account, updatedAt: now - index * 3_600_000 })
  }
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    const config = await ctx.db.query("dashboardConfig").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    if (!config) return null
    const [months, channels, sources] = await Promise.all([
      ctx.db.query("monthlyMetrics").collect(),
      ctx.db.query("channelMetrics").collect(),
      ctx.db.query("dataSources").collect(),
    ])
    return {
      config: { key: "primary" as const, conversionTarget: config.conversionTarget, activeCustomers: config.activeCustomers, priorActiveCustomers: config.priorActiveCustomers, churnTarget: config.churnTarget, insight: config.insight, pipelineHealth: config.pipelineHealth, updatedAt: config.updatedAt },
      months: months.map(({ _id, _creationTime, ...row }) => row).sort((a, b) => a.key.localeCompare(b.key)),
      channels: channels.map(({ _id, _creationTime, ...row }) => row),
      sources: sources.map(({ _id, _creationTime, ...row }) => row),
    }
  },
})

export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("dashboardConfig").first()
    if (existing) return false
    await writeDashboard(ctx, defaultDashboardData)
    await seedAccounts(ctx)
    return true
  },
})

export const save = mutation({
  args: { passcode: v.string(), data: v.object({ config: configValidator, months: v.array(monthValidator), channels: v.array(channelValidator), sources: v.array(sourceValidator) }) },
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
    for (const table of ["customers", "webhookEvents", "mockDeliveries"] as const) {
      const rows = await ctx.db.query(table).take(500)
      for (const row of rows) await ctx.db.delete(row._id)
      if (rows.length === 500) hasMore = true
    }
    if (hasMore) await ctx.scheduler.runAfter(0, internal.dashboard.clearDemoData, {})
    else await seedAccounts(ctx)
  },
})

export const recentEvents = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit = 12 }) => {
    return await ctx.db.query("webhookEvents").withIndex("by_received_at").order("desc").take(Math.min(limit, 50))
  },
})

export const customers = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit = 100 }) => {
    const customers = await ctx.db.query("customers").collect()
    return customers.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, Math.min(limit, 250))
  },
})
