import { useState } from "react"
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  Filter,
  Radio,
  Search,
  SlidersHorizontal,
  Users,
  Workflow,
} from "lucide-react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import type { EditableDashboardData } from "../../shared/dashboard"
import { cn } from "../lib/utils"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"

export type View = "overview" | "kpis" | "customers" | "revenue" | "journeys" | "sources" | "events"

type Customer = {
  _id: string
  externalId: string
  email?: string
  channelKey: string
  state: "lead" | "trial" | "activated" | "paid" | "churned"
  mrr: number
  updatedAt: number
}

type WebhookEvent = {
  _id: string
  providerEventId: string
  source: "stripe" | "ghl" | "admin"
  type: string
  status: "processed" | "duplicate" | "rejected"
  receivedAt: number
  processedAt?: number
  error?: string
  payload: unknown
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const integer = new Intl.NumberFormat("en-US")
const card = "rounded-xl border border-[#deded8] bg-white shadow-[0_1px_2px_rgba(20,32,44,.04)]"
const stateColors: Record<Customer["state"], string> = {
  lead: "bg-[#e8eef2] text-[#3f6073]",
  trial: "bg-[#fff1df] text-[#9a642b]",
  activated: "bg-[#fff0eb] text-[#b55239]",
  paid: "bg-[#e7f5ed] text-[#267a52]",
  churned: "bg-[#f2eded] text-[#8b5e5e]",
}

function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: React.ReactNode }) {
  return <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#e56346]">{eyebrow}</div><h1 className="text-[28px] font-bold tracking-[-0.045em] text-[#142737] sm:text-[32px]">{title}</h1><p className="mt-1 max-w-2xl text-[13px] text-[#737d84]">{description}</p></div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>
}

function EmptyState({ title, description, onAction }: { title: string; description: string; onAction: () => void }) {
  return <div className={cn(card, "grid min-h-[320px] place-items-center p-8 text-center")}><div><div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-[#edf0ee]"><Activity className="size-5 text-[#536672]" /></div><h2 className="text-base font-bold">{title}</h2><p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-[#7c858b]">{description}</p><Button className="mt-4" onClick={onAction}><Radio className="size-4" />Open Webhook Lab</Button></div></div>
}

export function WorkspaceView({ view, dashboard, customers, events, onOpenLab, onOpenEditor, onNavigate }: {
  view: Exclude<View, "overview">
  dashboard: EditableDashboardData
  customers: Customer[]
  events: WebhookEvent[]
  onOpenLab: () => void
  onOpenEditor: () => void
  onNavigate: (view: View) => void
}) {
  const [query, setQuery] = useState("")
  const [stateFilter, setStateFilter] = useState("all")
  const [sourceFilter, setSourceFilter] = useState("all")
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null)
  const latest = dashboard.months.at(-1)!
  const chartData = dashboard.months.map((month) => ({ ...month, conversion: Number(((month.paid / Math.max(month.trials, 1)) * 100).toFixed(1)) }))

  if (view === "kpis") {
    const metrics = [
      { name: "Trial → paid", value: `${((latest.paid / Math.max(latest.trials, 1)) * 100).toFixed(1)}%`, target: `${dashboard.config.conversionTarget}% target`, healthy: latest.paid / Math.max(latest.trials, 1) * 100 >= dashboard.config.conversionTarget },
      { name: "Monthly churn", value: `${((latest.churned / Math.max(dashboard.config.activeCustomers, 1)) * 100).toFixed(1)}%`, target: `< ${dashboard.config.churnTarget}% target`, healthy: latest.churned / Math.max(dashboard.config.activeCustomers, 1) * 100 < dashboard.config.churnTarget },
      { name: "Revenue per customer", value: money.format(latest.mrr / Math.max(dashboard.config.activeCustomers, 1)), target: "Current month", healthy: true },
      { name: "Activation rate", value: `${((latest.activated / Math.max(latest.trials, 1)) * 100).toFixed(1)}%`, target: `${integer.format(latest.activated)} activated`, healthy: true },
    ]
    return <><PageHeader eyebrow="Metric catalog" title="KPI Explorer" description="A single definition layer for the metrics leadership uses to make decisions." actions={<Button variant="outline" onClick={onOpenEditor}><SlidersHorizontal className="size-4" />Edit targets</Button>} /><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <div key={metric.name} className={cn(card, "p-4")}><div className="flex items-center justify-between"><span className="text-[11px] font-bold text-[#69747b]">{metric.name}</span><span className={cn("size-2 rounded-full", metric.healthy ? "bg-[#3db477]" : "bg-[#e46649]")} /></div><div className="mt-3 text-2xl font-bold tracking-[-.04em]">{metric.value}</div><div className="mt-1 text-[10px] text-[#8b9296]">{metric.target}</div></div>)}</div><div className={cn(card, "mt-3 p-5")}><div className="mb-4"><h2 className="text-sm font-bold">Metric history</h2><p className="mt-1 text-[11px] text-[#858c91]">Twelve-month conversion and target performance</p></div><div className="h-[320px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ left: -20, right: 8 }}><CartesianGrid stroke="#ecece8" vertical={false} /><XAxis dataKey="label" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `${value}%`} /><Tooltip /><Area type="monotone" dataKey="conversion" stroke="#ef684a" fill="#ef684a22" strokeWidth={2.5} /></AreaChart></ResponsiveContainer></div></div></>
  }

  if (view === "customers") {
    const filtered = customers.filter((customer) => (stateFilter === "all" || customer.state === stateFilter) && `${customer.email ?? ""} ${customer.externalId}`.toLowerCase().includes(query.toLowerCase()))
    return <><PageHeader eyebrow="Customer records" title="Customers" description="Normalized identities and lifecycle state assembled from every connected platform." actions={<Button onClick={onOpenLab}><Radio className="size-4" />Generate customer</Button>} />{customers.length === 0 ? <EmptyState title="No webhook customers yet" description="Run a lifecycle scenario to create a normalized customer from GHL, Admin Panel, and Stripe events." onAction={onOpenLab} /> : <div className={card}><div className="flex flex-col gap-3 border-b border-[#e9e9e5] p-4 sm:flex-row"><label className="relative flex-1"><Search className="absolute left-3 top-2.5 size-4 text-[#92989c]" /><input className="h-9 w-full rounded-lg border border-[#d9d9d3] pl-9 pr-3 text-xs outline-none focus:border-[#ef684a]" placeholder="Search email or customer ID" value={query} onChange={(event) => setQuery(event.target.value)} /></label><select className="h-9 rounded-lg border border-[#d9d9d3] bg-white px-3 text-xs" value={stateFilter} onChange={(event) => setStateFilter(event.target.value)}><option value="all">All states</option><option value="lead">Lead</option><option value="trial">Trial</option><option value="activated">Activated</option><option value="paid">Paid</option><option value="churned">Churned</option></select></div><div className="fine-scrollbar overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead><tr className="border-b border-[#eeeeea] text-[9px] uppercase tracking-wider text-[#959b9e]"><th className="px-5 py-3">Customer</th><th className="px-3 py-3">State</th><th className="px-3 py-3">Channel</th><th className="px-3 py-3">MRR</th><th className="px-5 py-3 text-right">Updated</th></tr></thead><tbody>{filtered.map((customer) => <tr key={customer._id} className="border-b border-[#f0f0ec] last:border-0"><td className="px-5 py-3"><div className="text-[11px] font-bold">{customer.email ?? customer.externalId}</div><div className="mt-0.5 text-[9px] text-[#92989c]">{customer.externalId}</div></td><td className="px-3 py-3"><Badge className={cn("border-0 capitalize", stateColors[customer.state])}>{customer.state}</Badge></td><td className="px-3 py-3 text-[11px] capitalize">{customer.channelKey.replace("-", " ")}</td><td className="px-3 py-3 text-[11px] font-bold">{money.format(customer.mrr)}</td><td className="px-5 py-3 text-right text-[10px] text-[#788188]">{new Date(customer.updatedAt).toLocaleString()}</td></tr>)}</tbody></table></div>{filtered.length === 0 && <p className="p-8 text-center text-xs text-[#8b9296]">No customers match these filters.</p>}</div>}</>
  }

  if (view === "revenue") {
    return <><PageHeader eyebrow="Revenue intelligence" title="Revenue" description="Monthly recurring revenue, growth, and first-touch contribution by channel." /><div className="grid gap-3 xl:grid-cols-[1.6fr_1fr]"><div className={cn(card, "p-5")}><h2 className="text-sm font-bold">MRR growth</h2><p className="mt-1 text-[11px] text-[#858c91]">Trailing twelve months</p><div className="mt-4 h-[300px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ left: 2, right: 8 }}><defs><linearGradient id="mrrFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#19364c" stopOpacity={.25} /><stop offset="1" stopColor="#19364c" stopOpacity={.02} /></linearGradient></defs><CartesianGrid stroke="#ecece8" vertical={false} /><XAxis dataKey="label" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `$${Math.round(value / 1000)}k`} /><Tooltip formatter={(value) => money.format(Number(value))} /><Area type="monotone" dataKey="mrr" stroke="#19364c" fill="url(#mrrFill)" strokeWidth={2.5} /></AreaChart></ResponsiveContainer></div></div><div className={cn(card, "p-5")}><h2 className="text-sm font-bold">Channel contribution</h2><div className="mt-5 space-y-4">{[...dashboard.channels].sort((a, b) => b.mrr - a.mrr).map((channel) => <div key={channel.key}><div className="mb-1.5 flex justify-between text-[11px]"><span className="font-semibold">{channel.name}</span><span className="font-bold">{money.format(channel.mrr)}</span></div><div className="h-2 rounded-full bg-[#eeeeea]"><div className="h-full rounded-full" style={{ background: channel.color, width: `${channel.mrr / Math.max(...dashboard.channels.map((item) => item.mrr)) * 100}%` }} /></div></div>)}</div></div></div></>
  }

  if (view === "journeys") {
    const stages = (["lead", "trial", "activated", "paid", "churned"] as const).map((state) => ({ state, count: customers.filter((customer) => customer.state === state).length }))
    return <>
      <PageHeader eyebrow="Lifecycle intelligence" title="Journeys" description="Follow normalized customers as webhook events move them through acquisition, product, and billing." actions={<Button onClick={onOpenLab}><Workflow className="size-4" />Run lifecycle</Button>} />
      {customers.length === 0 ? <EmptyState title="No journeys to visualize" description="Generate a lifecycle to watch one identity move from lead to paid across three source systems." onAction={onOpenLab} /> : <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{stages.map((stage, index) => <div key={stage.state} className={cn(card, "relative p-4")}><div className="text-[10px] font-bold uppercase tracking-wider text-[#858c91]">{stage.state}</div><div className="mt-2 text-2xl font-bold">{stage.count}</div>{index < stages.length - 1 && <ArrowRight className="absolute -right-2.5 top-1/2 z-10 hidden size-5 rounded-full bg-[#f2f1ed] p-1 text-[#9aa0a4] sm:block" />}</div>)}</div>
        <div className={cn(card, "mt-3 p-5")}><h2 className="mb-4 text-sm font-bold">Recent lifecycle activity</h2><div className="space-y-3">{customers.slice(0, 12).map((customer) => <div key={customer._id} className="flex items-center gap-3 border-b border-[#eeeeea] pb-3 last:border-0"><div className="grid size-8 shrink-0 place-items-center rounded-full bg-[#edf0ee] text-[10px] font-bold">{(customer.email ?? customer.externalId).slice(0, 2).toUpperCase()}</div><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-bold">{customer.email ?? customer.externalId}</div><div className="mt-0.5 text-[9px] text-[#92989c]">via {customer.channelKey.replace("-", " ")}</div></div><Badge className={cn("border-0 capitalize", stateColors[customer.state])}>{customer.state}</Badge><span className="hidden text-[9px] text-[#92989c] sm:block">{new Date(customer.updatedAt).toLocaleString()}</span></div>)}</div></div>
      </>}
    </>
  }

  if (view === "sources") {
    return <><PageHeader eyebrow="Ingestion infrastructure" title="Data sources" description="Connection status and throughput for every platform feeding the warehouse." actions={<><Button variant="outline" onClick={onOpenEditor}><SlidersHorizontal className="size-4" />Edit sources</Button><Button onClick={onOpenLab}><Radio className="size-4" />Test webhooks</Button></>} /><div className="grid gap-3 lg:grid-cols-3">{dashboard.sources.map((source) => <div key={source.key} className={cn(card, "p-5")}><div className="flex items-start justify-between"><div className="grid size-11 place-items-center rounded-xl text-base font-black text-white" style={{ background: source.color }}>{source.initial}</div><Badge className={source.status === "healthy" ? "border-[#cde6d8] bg-[#eaf6ef] text-[#287b53]" : "border-[#edd8b9] bg-[#fff4e2] text-[#95632d]"}><span className="mr-1.5 size-1.5 rounded-full bg-current" />{source.status}</Badge></div><h2 className="mt-4 text-base font-bold">{source.name}</h2><p className="mt-1 text-[11px] text-[#858c91]">{source.detail}</p><div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#eeeeea] pt-4"><div><div className="text-[9px] uppercase text-[#92989c]">Records</div><div className="mt-1 text-sm font-bold">{integer.format(source.records)}</div></div><div><div className="text-[9px] uppercase text-[#92989c]">Last event</div><div className="mt-1 text-[11px] font-bold">{new Date(source.lastEventAt).toLocaleString()}</div></div></div><Button variant="outline" className="mt-4 w-full" onClick={() => { setSourceFilter(source.key); onNavigate("events") }}><Activity className="size-4" />View events</Button></div>)}</div></>
  }

  const filteredEvents = events.filter((event) => sourceFilter === "all" || event.source === sourceFilter)
  return <><PageHeader eyebrow="Webhook audit log" title="Event stream" description="Every received provider event, processing result, and normalized payload in one traceable ledger." actions={<Button onClick={onOpenLab}><Radio className="size-4" />Emit event</Button>} /><div className={card}><div className="flex items-center justify-between gap-3 border-b border-[#e9e9e5] p-4"><div className="flex items-center gap-2 text-xs font-bold"><Activity className="size-4 text-[#ef684a]" />{filteredEvents.length} recent events</div><select className="h-8 rounded-lg border border-[#d9d9d3] bg-white px-3 text-xs" value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)}><option value="all">All sources</option><option value="stripe">Stripe</option><option value="ghl">GoHighLevel</option><option value="admin">Admin Panel</option></select></div>{events.length === 0 ? <div className="p-8"><EmptyState title="The event ledger is empty" description="Emit an event to test delivery, deduplication, normalization, and reactive dashboard updates." onAction={onOpenLab} /></div> : <div className="divide-y divide-[#eeeeea]">{filteredEvents.map((event) => <button key={event._id} onClick={() => setExpandedEvent(expandedEvent === event._id ? null : event._id)} className="block w-full p-4 text-left hover:bg-[#fafaf7]"><div className="flex items-center gap-3"><span className={cn("size-2 rounded-full", event.status === "processed" ? "bg-[#3db477]" : "bg-[#dc664b]")} /><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-bold">{event.type}</div><div className="mt-0.5 truncate text-[9px] text-[#92989c]">{event.providerEventId}</div></div><Badge className="capitalize">{event.source}</Badge><span className="hidden text-[10px] text-[#788188] sm:block">{new Date(event.receivedAt).toLocaleString()}</span></div>{expandedEvent === event._id && <pre className="fine-scrollbar mt-3 overflow-x-auto rounded-lg bg-[#142737] p-3 text-[10px] leading-5 text-[#cbd6dd]">{JSON.stringify(event.payload, null, 2)}</pre>}</button>)}</div>}</div></>
}
