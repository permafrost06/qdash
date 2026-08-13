import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  dashboardConfig: defineTable({
    key: v.string(),
    conversionTarget: v.number(),
    activeCustomers: v.number(),
    priorActiveCustomers: v.number(),
    churnTarget: v.number(),
    insight: v.string(),
    pipelineHealth: v.number(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),
  monthlyMetrics: defineTable({
    key: v.string(),
    label: v.string(),
    leads: v.number(),
    trials: v.number(),
    activated: v.number(),
    paid: v.number(),
    mrr: v.number(),
    churned: v.number(),
  }).index("by_key", ["key"]),
  channelMetrics: defineTable({
    key: v.string(),
    name: v.string(),
    leads: v.number(),
    trials: v.number(),
    paid: v.number(),
    mrr: v.number(),
    priorMrr: v.number(),
    color: v.string(),
  }).index("by_key", ["key"]),
  dataSources: defineTable({
    key: v.union(v.literal("stripe"), v.literal("ghl"), v.literal("admin")),
    name: v.string(),
    detail: v.string(),
    color: v.string(),
    initial: v.string(),
    records: v.number(),
    status: v.union(v.literal("healthy"), v.literal("delayed"), v.literal("offline")),
    lastEventAt: v.number(),
  }).index("by_key", ["key"]),
  customers: defineTable({
    externalId: v.string(),
    unifiedId: v.optional(v.string()),
    stripeId: v.optional(v.string()),
    ghlId: v.optional(v.string()),
    adminId: v.optional(v.string()),
    name: v.optional(v.string()),
    company: v.optional(v.string()),
    plan: v.optional(v.string()),
    email: v.optional(v.string()),
    channelKey: v.string(),
    state: v.union(v.literal("lead"), v.literal("trial"), v.literal("activated"), v.literal("paid"), v.literal("churned")),
    mrr: v.number(),
    updatedAt: v.number(),
  }).index("by_external_id", ["externalId"])
    .index("by_unified_id", ["unifiedId"])
    .index("by_stripe_id", ["stripeId"])
    .index("by_ghl_id", ["ghlId"])
    .index("by_admin_id", ["adminId"])
    .index("by_updated_at", ["updatedAt"]),
  webhookEvents: defineTable({
    providerEventId: v.string(),
    customerId: v.optional(v.string()),
    source: v.union(v.literal("stripe"), v.literal("ghl"), v.literal("admin")),
    type: v.string(),
    payload: v.optional(v.any()),
    status: v.union(v.literal("processed"), v.literal("duplicate"), v.literal("rejected")),
    receivedAt: v.number(),
    processedAt: v.optional(v.number()),
    error: v.optional(v.string()),
  }).index("by_provider_event_id", ["providerEventId"])
    .index("by_customer_id_received_at", ["customerId", "receivedAt"])
    .index("by_received_at", ["receivedAt"]),
  webhookEventPayloads: defineTable({
    eventId: v.id("webhookEvents"),
    payload: v.any(),
  }).index("by_event_id", ["eventId"]),
  mockDeliveries: defineTable({
    providerEventId: v.string(),
    source: v.union(v.literal("stripe"), v.literal("ghl"), v.literal("admin")),
    type: v.string(),
    customerId: v.string(),
    status: v.union(v.literal("delivered"), v.literal("failed")),
    attempts: v.number(),
    statusCode: v.optional(v.number()),
    error: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),
  mockStream: defineTable({
    key: v.string(),
    running: v.boolean(),
    scenario: v.union(v.literal("growth"), v.literal("lifecycle"), v.literal("churn-risk")),
    intervalMs: v.number(),
    generation: v.number(),
    expiresAt: v.optional(v.number()),
    lastRunAt: v.optional(v.number()),
  }).index("by_key", ["key"]),
})
