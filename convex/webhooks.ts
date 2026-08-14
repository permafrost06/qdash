import { v } from "convex/values"
import { internalMutation } from "./_generated/server"

const sourceValidator = v.union(v.literal("stripe"), v.literal("ghl"), v.literal("admin"))

export const ingest = internalMutation({
  args: { source: sourceValidator, providerEventId: v.string(), type: v.string(), payload: v.any() },
  handler: async (ctx, event) => {
    const existing = await ctx.db.query("webhookEvents").withIndex("by_provider_event_id", (q) => q.eq("providerEventId", event.providerEventId)).unique()
    if (existing) return { duplicate: true }

    const receivedAt = Date.now()
    const eventId = await ctx.db.insert("webhookEvents", {
      providerEventId: event.providerEventId,
      customerId: String(event.payload.customerId ?? event.payload.id ?? event.providerEventId),
      source: event.source,
      type: event.type,
      status: "processed",
      receivedAt,
    })
    await ctx.db.insert("webhookEventPayloads", { eventId, payload: event.payload })
    const source = await ctx.db.query("dataSources").withIndex("by_key", (q) => q.eq("key", event.source)).unique()
    if (!source) {
      await ctx.db.patch(eventId, { status: "rejected", error: "Dashboard has not been seeded" })
      return { duplicate: false, rejected: true }
    }

    const monthKey = String(event.payload.monthKey ?? "2026-08")
    const weekKey = String(event.payload.weekKey ?? "2026-W36")
    const channelKey = String(event.payload.channelKey ?? "organic")
    const customerId = String(event.payload.customerId ?? event.payload.id ?? event.providerEventId)
    const parsedCount = Number(event.payload.count ?? 1)
    const count = Number.isFinite(parsedCount) ? Math.max(1, Math.floor(parsedCount)) : 1
    const month = await ctx.db.query("monthlyMetrics").withIndex("by_key", (q) => q.eq("key", monthKey)).unique()
    const weeks = await ctx.db.query("weeklyMetrics").collect()
    const week = weeks.find((row) => row.key === weekKey)
    const channel = await ctx.db.query("channelMetrics").withIndex("by_key", (q) => q.eq("key", channelKey)).unique()
    const config = await ctx.db.query("dashboardConfig").withIndex("by_key", (q) => q.eq("key", "primary")).unique()
    const sourceId = String(
      event.source === "stripe"
        ? event.payload.stripeCustomerId ?? customerId
        : event.source === "ghl"
          ? event.payload.ghlContactId ?? customerId
          : event.payload.adminId ?? customerId,
    )
    const unifiedId = event.payload.unifiedCustomerId ? String(event.payload.unifiedCustomerId) : undefined
    const customer =
      (unifiedId ? await ctx.db.query("customers").withIndex("by_unified_id", (q) => q.eq("unifiedId", unifiedId)).unique() : null) ??
      (event.source === "stripe"
        ? await ctx.db.query("customers").withIndex("by_stripe_id", (q) => q.eq("stripeId", sourceId)).unique()
        : event.source === "ghl"
          ? await ctx.db.query("customers").withIndex("by_ghl_id", (q) => q.eq("ghlId", sourceId)).unique()
          : await ctx.db.query("customers").withIndex("by_admin_id", (q) => q.eq("adminId", sourceId)).unique()) ??
      await ctx.db.query("customers").withIndex("by_external_id", (q) => q.eq("externalId", customerId)).unique()
    if (customer && customer.externalId !== customerId) {
      await ctx.db.patch(eventId, { customerId: customer.externalId })
    }

    if (!month || !week || !channel || !config) {
      await ctx.db.patch(eventId, { status: "rejected", error: "Unknown week, month, or channel" })
      return { duplicate: false, rejected: true }
    }

    const setCustomer = async (state: "lead" | "trial" | "activated" | "paid" | "churned", mrr = customer?.mrr ?? 0) => {
      const mappedId = event.source === "stripe" ? { stripeId: sourceId } : event.source === "ghl" ? { ghlId: sourceId } : { adminId: sourceId }
      const value = { externalId: customer?.externalId ?? customerId, unifiedId: customer?.unifiedId ?? unifiedId ?? `qd_${customerId}`, ...mappedId, email: event.payload.email ? String(event.payload.email) : customer?.email, channelKey, state, mrr, updatedAt: receivedAt }
      if (customer) await ctx.db.patch(customer._id, value)
      else await ctx.db.insert("customers", value)
    }
    const revealWeek = async () => await ctx.db.patch(week._id, { eventCount: (week.eventCount ?? 0) + 1 })

    if (event.source === "ghl" && event.type === "contact.created") {
      await revealWeek()
      await ctx.db.patch(month._id, { leads: month.leads + count })
      await ctx.db.patch(week._id, { leads: week.leads + count })
      await ctx.db.patch(channel._id, { leads: channel.leads + count })
      await setCustomer("lead")
    } else if (event.source === "admin" && event.type === "trial.started") {
      await revealWeek()
      if (customer?.state !== "trial") {
        await ctx.db.patch(month._id, { trials: month.trials + count })
        await ctx.db.patch(week._id, { trials: week.trials + count })
        await ctx.db.patch(channel._id, { trials: channel.trials + count })
      }
      await setCustomer("trial")
    } else if (event.source === "admin" && event.type === "customer.activated") {
      await revealWeek()
      if (customer?.state !== "activated") await ctx.db.patch(month._id, { activated: month.activated + count })
      if (customer?.state !== "activated") await ctx.db.patch(week._id, { activated: week.activated + count })
      await setCustomer(customer?.state === "paid" || customer?.state === "churned" ? customer.state : "activated")
    } else if (event.source === "stripe" && event.type === "invoice.payment_succeeded") {
      await revealWeek()
      const amount = Math.max(0, Number(event.payload.mrr ?? event.payload.amount ?? 0))
      if (customer?.state !== "paid") {
        await ctx.db.patch(month._id, { paid: month.paid + count, mrr: month.mrr + amount })
        await ctx.db.patch(week._id, { paid: week.paid + count })
        for (const snapshot of weeks.filter((row) => row.key >= weekKey)) {
          await ctx.db.patch(snapshot._id, { mrr: snapshot.mrr + amount })
        }
        await ctx.db.patch(channel._id, { paid: channel.paid + count, mrr: channel.mrr + amount })
        await ctx.db.patch(config._id, { activeCustomers: config.activeCustomers + count, updatedAt: receivedAt })
      }
      await setCustomer("paid", amount)
    } else if (event.source === "stripe" && event.type === "customer.subscription.deleted") {
      await revealWeek()
      const amount = Math.max(0, Number(event.payload.mrr ?? customer?.mrr ?? 0))
      if (customer?.state !== "churned") {
        await ctx.db.patch(month._id, { churned: month.churned + count, mrr: Math.max(0, month.mrr - amount) })
        await ctx.db.patch(week._id, { churned: week.churned + count })
        for (const snapshot of weeks.filter((row) => row.key >= weekKey)) {
          await ctx.db.patch(snapshot._id, { mrr: Math.max(0, snapshot.mrr - amount) })
        }
        await ctx.db.patch(channel._id, { mrr: Math.max(0, channel.mrr - amount) })
        await ctx.db.patch(config._id, { activeCustomers: Math.max(0, config.activeCustomers - count), updatedAt: receivedAt })
      }
      await setCustomer("churned", 0)
    } else if (event.source === "stripe" && event.type === "customer.subscription.created") {
      await revealWeek()
      await setCustomer(customer?.state ?? "activated", Number(event.payload.mrr ?? 0))
    } else if (event.source === "ghl" && event.type === "opportunity.status_changed") {
      await revealWeek()
      await setCustomer(customer?.state ?? "lead")
    } else {
      await ctx.db.patch(eventId, { status: "rejected", error: `Unsupported event type: ${event.type}` })
      return { duplicate: false, rejected: true }
    }

    await ctx.db.patch(source._id, { records: source.records + 1, status: "healthy", lastEventAt: receivedAt })
    await ctx.db.patch(eventId, { processedAt: Date.now() })
    return { duplicate: false, rejected: false }
  },
})
