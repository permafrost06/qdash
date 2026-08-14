import { useState } from "react";
import { useQuery } from "convex/react";
import { Activity, Braces, CheckCircle2, Database, GitMerge } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EditableDashboardData } from "../../shared/dashboard";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Badge } from "./ui/badge";
import { cn } from "../lib/utils";

export type View = "overview" | "customers" | "kpis" | "sources" | "tables";

type WebhookEvent = {
  _id: Id<"webhookEvents">;
  providerEventId: string;
  source: "stripe" | "ghl" | "admin";
  type: string;
  status: "processed" | "duplicate" | "rejected";
  receivedAt: number;
  processedAt?: number;
  error?: string;
};

function EventPayload({ eventId }: { eventId: Id<"webhookEvents"> }) {
  const payload = useQuery(api.dashboard.eventPayload, { eventId });

  return (
    <pre className="fine-scrollbar mt-3 overflow-x-auto rounded-lg bg-[#142737] p-3 text-[10px] leading-5 text-[#cbd6dd]">
      {payload === undefined ? "Loading payload..." : JSON.stringify(payload, null, 2)}
    </pre>
  );
}

type MetricKey = "conversion" | "mrr" | "churn";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const integer = new Intl.NumberFormat("en-US");
const card = "rounded-xl border border-[#deded8] bg-white shadow-[0_1px_2px_rgba(20,32,44,.04)]";

const metricMeta: Record<
  MetricKey,
  {
    name: string;
    description: string;
    formula: string;
    sources: string;
    format: (value: number) => string;
  }
> = {
  conversion: {
    name: "Trial to paid conversion",
    description: "Share of trial accounts that start a paid Stripe subscription within 30 days of trial creation.",
    formula: "COUNT(DISTINCT paid_account_id) / COUNT(DISTINCT trial_account_id)",
    sources: "Product trials + Stripe subscriptions",
    format: (value) => `${value.toFixed(1)}%`,
  },
  mrr: {
    name: "Monthly recurring revenue",
    description: "Recurring subscription value active at the end of each calendar month, excluding one-time payments.",
    formula: "SUM(active_subscription_monthly_amount)",
    sources: "Stripe subscriptions",
    format: (value) => money.format(value),
  },
  churn: {
    name: "Customer churn",
    description: "Share of active paid accounts that cancelled during the month.",
    formula: "COUNT(churned_account_id) / opening_active_accounts",
    sources: "Stripe subscriptions + normalized accounts",
    format: (value) => `${value.toFixed(1)}%`,
  },
};

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-5">
      <h1 className="text-[28px] font-bold tracking-[-0.045em] text-[#142737] sm:text-[32px]">{title}</h1>
      <p className="mt-1 max-w-2xl text-[13px] text-[#737d84]">{description}</p>
    </div>
  );
}

export function WorkspaceView({
  view,
  dashboard,
  events,
}: {
  view: "kpis" | "sources";
  dashboard: EditableDashboardData;
  events: WebhookEvent[];
}) {
  const [metric, setMetric] = useState<MetricKey>("conversion");
  const [range, setRange] = useState<"6" | "12">("6");
  const [sourceFilter, setSourceFilter] = useState<"all" | WebhookEvent["source"]>("all");
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);

  if (view === "kpis") {
    const latest = dashboard.months.at(-1)!;
    const months = range === "6" ? dashboard.months.slice(-6) : dashboard.months;
    const activeByMonth = dashboard.months.map((_, index) => {
      const distance = dashboard.months.length - 1 - index;
      return Math.max(1, dashboard.config.activeCustomers - distance * 75);
    });
    const chartData = months.map((month) => {
      const fullIndex = dashboard.months.findIndex((item) => item.key === month.key);
      return {
        month: month.label,
        conversion: (month.paid / Math.max(month.trials, 1)) * 100,
        mrr: month.mrr,
        churn: (month.churned / Math.max(activeByMonth[fullIndex], 1)) * 100,
      };
    });
    const latestValue =
      metric === "conversion"
        ? (latest.paid / Math.max(latest.trials, 1)) * 100
        : metric === "mrr"
          ? latest.mrr
          : (latest.churned / Math.max(dashboard.config.activeCustomers, 1)) * 100;
    const meta = metricMeta[metric];

    return (
      <>
        <PageHeader
          title="KPI Explorer"
          description="Choose a governed metric, inspect its definition, and trend it without rebuilding a spreadsheet."
        />

        <div className="grid gap-3 lg:grid-cols-[270px_minmax(0,1fr)]">
          <aside className={cn(card, "h-fit p-2")}>
            <div className="px-3 pb-2 pt-2 text-[9px] font-bold uppercase tracking-[.12em] text-[#8a9195]">Metric catalog</div>
            {(Object.keys(metricMeta) as MetricKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setMetric(key)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-[11px] font-semibold",
                  metric === key ? "bg-[#eaf5f3] text-[#006f76]" : "text-[#5d6971] hover:bg-[#f5f5f1]",
                )}
              >
                {metricMeta[key].name}
                {metric === key && <CheckCircle2 className="size-3.5" />}
              </button>
            ))}
          </aside>

          <div className="min-w-0 space-y-3">
            <section className={cn(card, "p-4 sm:p-5")}>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[.12em] text-[#008088]">Current value</div>
                  <h2 className="mt-1 text-base font-bold">{meta.name}</h2>
                  <div className="mt-3 text-[32px] font-bold tracking-[-.05em] text-[#142737]">{meta.format(latestValue)}</div>
                </div>
                <select
                  value={range}
                  onChange={(event) => setRange(event.target.value as "6" | "12")}
                  className="h-9 rounded-lg border border-[#d8dad5] bg-white px-3 text-[11px] font-semibold outline-none focus:border-[#008088]"
                >
                  <option value="6">Last 6 months</option>
                  <option value="12">Last 12 months</option>
                </select>
              </div>
              <div className="mt-4 h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ left: metric === "mrr" ? 4 : -20, right: 8 }}>
                    <defs>
                      <linearGradient id="metricFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#008088" stopOpacity={0.2} />
                        <stop offset="1" stopColor="#008088" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#ecece8" vertical={false} />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} dy={8} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value) =>
                        metric === "mrr" ? `$${Math.round(value / 1000)}k` : `${Number(value).toFixed(0)}%`
                      }
                    />
                    <Tooltip formatter={(value) => meta.format(Number(value))} />
                    <Area
                      type="monotone"
                      dataKey={metric}
                      stroke="#008088"
                      fill="url(#metricFill)"
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className={cn(card, "grid gap-5 p-4 sm:grid-cols-2 sm:p-5")}>
              <div>
                <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.1em] text-[#69747b]">
                  <Braces className="size-3.5 text-[#008088]" />
                  Business definition
                </div>
                <p className="text-[11px] leading-5 text-[#69747b]">{meta.description}</p>
                <code className="mt-3 block overflow-x-auto rounded-lg bg-[#142737] p-3 text-[10px] leading-5 text-[#d7e4e8]">{meta.formula}</code>
              </div>
              <div>
                <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.1em] text-[#69747b]">
                  <GitMerge className="size-3.5 text-[#008088]" />
                  Metric contract
                </div>
                <dl className="space-y-3 text-[11px]">
                  <div className="flex justify-between gap-4 border-b border-[#eeeeea] pb-3">
                    <dt className="text-[#8a9195]">Source models</dt>
                    <dd className="text-right font-semibold">{meta.sources}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[#eeeeea] pb-3">
                    <dt className="text-[#8a9195]">Time grain</dt>
                    <dd className="font-semibold">Calendar month</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#8a9195]">Refresh</dt>
                    <dd className="font-semibold text-[#278255]">On webhook receipt</dd>
                  </div>
                </dl>
              </div>
            </section>
          </div>
        </div>
      </>
    );
  }

  const filteredEvents = events.filter(
    (event) => sourceFilter === "all" || event.source === sourceFilter,
  );

  return (
    <>
      <PageHeader
        title="Data sources"
        description="Monitor the three systems feeding the warehouse and trace every webhook through normalization."
      />

      <section className="grid gap-3 lg:grid-cols-3">
        {dashboard.sources.map((source) => (
          <button
            key={source.key}
            onClick={() => setSourceFilter(source.key)}
            className={cn(
              card,
              "p-4 text-left transition-colors sm:p-5",
              sourceFilter === source.key && "border-[#7bb8b6] ring-2 ring-[#008088]/10",
            )}
          >
            <div className="flex items-start justify-between">
              <div
                className="grid size-10 place-items-center rounded-xl text-sm font-black text-white"
                style={{ background: source.color }}
              >
                {source.initial}
              </div>
              <Badge className="border-[#cde6d8] bg-[#eaf6ef] text-[#287b53]">
                <span className="mr-1.5 size-1.5 rounded-full bg-current" />
                {source.status}
              </Badge>
            </div>
            <h2 className="mt-4 text-sm font-bold">{source.name}</h2>
            <p className="mt-1 text-[10px] text-[#858c91]">{source.detail}</p>
            <div className="mt-4 flex items-end justify-between border-t border-[#eeeeea] pt-3">
              <div>
                <div className="text-[9px] uppercase text-[#92989c]">Warehouse rows</div>
                <div className="mt-1 text-xs font-bold">{integer.format(source.records)}</div>
              </div>
              <div className="text-right">
                <div className="text-[9px] uppercase text-[#92989c]">Last event</div>
                <div className="mt-1 text-[10px] font-bold">{new Date(source.lastEventAt).toLocaleTimeString()}</div>
              </div>
            </div>
          </button>
        ))}
      </section>

      <section className={cn(card, "mt-3 overflow-hidden")}>
        <div className="flex flex-col justify-between gap-3 border-b border-[#e9e9e5] p-4 sm:flex-row sm:items-center sm:px-5">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-[#008088]" />
              <h2 className="text-sm font-bold">Webhook audit trail</h2>
            </div>
            <p className="mt-1 text-[10px] text-[#858c91]">Latest 50 webhook deliveries; historical imports are excluded</p>
          </div>
          <select
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value as typeof sourceFilter)}
            className="h-8 rounded-lg border border-[#d9d9d3] bg-white px-3 text-[11px]"
          >
            <option value="all">All sources</option>
            <option value="stripe">Stripe</option>
            <option value="ghl">GoHighLevel</option>
            <option value="admin">Product</option>
          </select>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="grid min-h-[180px] place-items-center p-8 text-center">
            <div>
              <Database className="mx-auto size-5 text-[#8c969b]" />
              <p className="mt-2 text-xs font-semibold">No recent webhook deliveries for this source.</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#eeeeea]">
            {filteredEvents.map((event) => (
              <button
                key={event._id}
                onClick={() => setExpandedEvent(expandedEvent === event._id ? null : event._id)}
                className="block w-full p-4 text-left hover:bg-[#fafaf7] sm:px-5"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      event.status === "processed" ? "bg-[#3db477]" : "bg-[#dc664b]",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-bold">{event.type}</div>
                    <div className="mt-0.5 truncate text-[9px] text-[#92989c]">{event.providerEventId}</div>
                  </div>
                  <Badge className="capitalize">{event.source}</Badge>
                  <span className="hidden min-w-[140px] text-right text-[10px] text-[#788188] sm:block">
                    {new Date(event.receivedAt).toLocaleString()}
                  </span>
                </div>
                {expandedEvent === event._id && (
                  <EventPayload eventId={event._id} />
                )}
              </button>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
