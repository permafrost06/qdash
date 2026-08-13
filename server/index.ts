import cors from "@fastify/cors"
import { config } from "dotenv"
import Fastify from "fastify"
import { randomUUID } from "node:crypto"

config({ path: ".env.local" })
config()

type Source = "stripe" | "ghl" | "admin"
type EventKind = "lead" | "trial" | "activation" | "subscription" | "payment" | "cancellation"
type Scenario = "growth" | "lifecycle" | "churn-risk"

type Delivery = {
  id: string
  source: Source
  type: string
  customerId: string
  status: "delivered" | "failed"
  attempts: number
  statusCode?: number
  error?: string
  createdAt: number
}

const app = Fastify({ logger: true })
await app.register(cors, { origin: true })

const port = Number(process.env.MOCK_SERVER_PORT ?? 8787)
const webhookOrigin = process.env.CONVEX_WEBHOOK_URL?.replace(/\/$/, "")
const controlPasscode = process.env.MOCK_CONTROL_PASSCODE
const deliveries: Delivery[] = []
let timer: NodeJS.Timeout | undefined
let intervalMs = 5000
let scenario: Scenario = "growth"

const eventTypes: Record<EventKind, { source: Source; type: string }> = {
  lead: { source: "ghl", type: "contact.created" },
  trial: { source: "admin", type: "trial.started" },
  activation: { source: "admin", type: "customer.activated" },
  subscription: { source: "stripe", type: "customer.subscription.created" },
  payment: { source: "stripe", type: "invoice.payment_succeeded" },
  cancellation: { source: "stripe", type: "customer.subscription.deleted" },
}

const channelKeys = ["self-serve", "sales-demo", "partners", "organic"]

function authorize(request: { headers: Record<string, unknown> }) {
  if (!controlPasscode || request.headers["x-demo-passcode"] !== controlPasscode) throw Object.assign(new Error("Invalid control passcode"), { statusCode: 401 })
}

function buildEvent(kind: EventKind, context: { customerId?: string; channelKey?: string; mrr?: number } = {}) {
  const definition = eventTypes[kind]
  const customerId = context.customerId ?? `cus_demo_${randomUUID().slice(0, 8)}`
  const channelKey = context.channelKey ?? channelKeys[Math.floor(Math.random() * channelKeys.length)]
  const mrr = context.mrr ?? [149, 299, 599][Math.floor(Math.random() * 3)]
  const plan = mrr >= 599 ? "Enterprise" : mrr >= 299 ? "Pro" : "Basic"
  return {
    source: definition.source,
    event: {
      id: `evt_${definition.source}_${randomUUID()}`,
      type: definition.type,
      created: Date.now(),
      data: {
        customerId,
        email: `${customerId}@resimpli-demo.test`,
        channelKey,
        monthKey: "2026-08",
        mrr,
        amount: mrr,
        plan,
        activationSignal: kind === "activation" ? ["seller_list_imported", "first_skip_trace", "drip_campaign_launched", "ai_call_completed"][Math.floor(Math.random() * 4)] : undefined,
        opportunityStatus: kind === "lead" ? "open" : undefined,
      },
    },
  }
}

async function deliver(kind: EventKind, context?: Parameters<typeof buildEvent>[1]) {
  if (!webhookOrigin) throw new Error("CONVEX_WEBHOOK_URL is not configured")
  const { source, event } = buildEvent(kind, context)
  let lastError = "Delivery failed"
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(`${webhookOrigin}/webhooks/${source}`, {
        method: "POST",
        headers: { "content-type": "application/json", "user-agent": "resimpli-mock-webhooks/1.0" },
        body: JSON.stringify(event),
      })
      if (!response.ok) throw new Error(`${response.status} ${await response.text()}`)
      const delivery: Delivery = { id: event.id, source, type: event.type, customerId: event.data.customerId, status: "delivered", attempts: attempt, statusCode: response.status, createdAt: Date.now() }
      deliveries.unshift(delivery)
      deliveries.splice(100)
      return delivery
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempt - 1)))
    }
  }
  const delivery: Delivery = { id: event.id, source, type: event.type, customerId: event.data.customerId, status: "failed", attempts: 3, error: lastError, createdAt: Date.now() }
  deliveries.unshift(delivery)
  deliveries.splice(100)
  return delivery
}

async function runScenario(selected: Scenario) {
  const customerId = `cus_demo_${randomUUID().slice(0, 8)}`
  const channelKey = channelKeys[Math.floor(Math.random() * channelKeys.length)]
  const mrr = [149, 299, 599][Math.floor(Math.random() * 3)]
  const context = { customerId, channelKey, mrr }
  if (selected === "churn-risk") {
    return [await deliver("subscription", context), await deliver("payment", context), await deliver("cancellation", context)]
  }
  const kinds: EventKind[] = selected === "lifecycle" ? ["lead", "trial", "activation", "subscription", "payment"] : ["lead", "trial", "activation", "payment"]
  const result: Delivery[] = []
  for (const kind of kinds) result.push(await deliver(kind, context))
  return result
}

function startSchedule() {
  if (timer) clearInterval(timer)
  timer = setInterval(() => void runScenario(scenario), intervalMs)
}

app.get("/mock-api/health", async () => ({ ok: true, configured: Boolean(webhookOrigin), running: Boolean(timer), intervalMs, scenario }))

app.get("/mock-api/status", async (request) => {
  authorize(request)
  return { running: Boolean(timer), intervalMs, scenario, deliveries: deliveries.slice(0, 20), webhookOrigin: webhookOrigin ?? null }
})

app.post<{ Body: { kind: EventKind; customerId?: string; channelKey?: string; mrr?: number } }>("/mock-api/emit", async (request) => {
  authorize(request)
  if (!eventTypes[request.body.kind]) throw Object.assign(new Error("Unknown event kind"), { statusCode: 400 })
  return await deliver(request.body.kind, request.body)
})

app.post<{ Body: { scenario: Scenario } }>("/mock-api/scenario", async (request) => {
  authorize(request)
  if (!["growth", "lifecycle", "churn-risk"].includes(request.body.scenario)) throw Object.assign(new Error("Unknown scenario"), { statusCode: 400 })
  return await runScenario(request.body.scenario)
})

app.post<{ Body: { scenario: Scenario; intervalMs: number } }>("/mock-api/stream/start", async (request) => {
  authorize(request)
  scenario = request.body.scenario
  intervalMs = Math.max(2000, Math.min(60_000, Number(request.body.intervalMs)))
  startSchedule()
  return { running: true, intervalMs, scenario }
})

app.post("/mock-api/stream/stop", async (request) => {
  authorize(request)
  if (timer) clearInterval(timer)
  timer = undefined
  return { running: false, intervalMs, scenario }
})

app.setErrorHandler((error, _request, reply) => reply.status(error.statusCode ?? 500).send({ error: error.message }))

await app.listen({ host: "0.0.0.0", port })
