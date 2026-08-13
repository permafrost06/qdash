import { httpRouter } from "convex/server"
import { internal } from "./_generated/api"
import { httpAction } from "./_generated/server"

const http = httpRouter()

for (const source of ["stripe", "ghl", "admin"] as const) {
  http.route({
    path: `/webhooks/${source}`,
    method: "POST",
    handler: httpAction(async (ctx, request) => {
      try {
        const body = await request.json()
        if (!body || typeof body !== "object") return new Response("Invalid JSON body", { status: 400 })
        const event = body as Record<string, unknown>
        if (typeof event.id !== "string" || typeof event.type !== "string" || !event.data || typeof event.data !== "object") {
          return new Response("Expected id, type, and data", { status: 400 })
        }
        const result = await ctx.runMutation(internal.webhooks.ingest, { source, providerEventId: event.id, type: event.type, payload: event.data })
        return Response.json(result, { status: result.duplicate ? 200 : 202 })
      } catch (error) {
        return new Response(error instanceof Error ? error.message : "Webhook failed", { status: 500 })
      }
    }),
  })
}

http.route({ path: "/health", method: "GET", handler: httpAction(async () => Response.json({ ok: true })) })

export default http
