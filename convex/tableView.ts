import { paginationOptsValidator } from "convex/server"
import { v } from "convex/values"
import { query } from "./_generated/server"

const tableValidator = v.union(
  v.literal("monthlyMetrics"),
  v.literal("weeklyMetrics"),
  v.literal("channelMetrics"),
  v.literal("customers"),
  v.literal("webhookEvents"),
  v.literal("webhookEventPayloads"),
  v.literal("mockDeliveries"),
  v.literal("mockStream"),
)

export const rows = query({
  args: { table: tableValidator, paginationOpts: paginationOptsValidator },
  handler: async (ctx, { table, paginationOpts }) => {
    const requested = Number.isFinite(paginationOpts.numItems) ? Math.floor(paginationOpts.numItems) : 25
    const options = { ...paginationOpts, numItems: Math.max(1, Math.min(requested, 50)) }

    switch (table) {
      case "monthlyMetrics":
      case "weeklyMetrics":
        return await ctx.db.query(table).withIndex("by_key").order("desc").paginate(options)
      case "channelMetrics":
        return await ctx.db.query(table).withIndex("by_key").order("asc").paginate(options)
      case "customers":
        return await ctx.db.query(table).withIndex("by_updated_at").order("desc").paginate(options)
      case "webhookEvents":
        return await ctx.db.query(table).withIndex("by_received_at").order("desc").paginate(options)
      case "webhookEventPayloads":
        return await ctx.db.query(table).order("desc").paginate(options)
      case "mockDeliveries":
        return await ctx.db.query(table).withIndex("by_created_at").order("desc").paginate(options)
      case "mockStream":
        return await ctx.db.query(table).withIndex("by_key").order("asc").paginate(options)
    }
  },
})
