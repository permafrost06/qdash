import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Command,
  Database,
  Gauge,
  LayoutDashboard,
  Menu,
  ScanSearch,
  Table2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { MultiMetricChart, WebhookEventRow, WorkspaceView, type View } from "./components/workspace-view";
import { CustomerInspector } from "./components/customer-inspector";
import { TableView } from "./components/table-view";
import { Button } from "./components/ui/button";
import { DemoDataControls } from "./components/webhook-lab";
import { cn } from "./lib/utils";
import { useRuntimeData } from "./lib/runtime-data";

const navItems = [
  { id: "overview" as const, name: "Dashboard", icon: LayoutDashboard },
  { id: "customers" as const, name: "Customers", icon: ScanSearch },
  { id: "kpis" as const, name: "KPI Explorer", icon: Gauge },
  { id: "sources" as const, name: "Data sources", icon: Database },
  { id: "tables" as const, name: "Table view", icon: Table2 },
];

const viewTitles: Record<View, string> = {
  overview: "Dashboard",
  customers: "Customers",
  kpis: "KPI Explorer",
  sources: "Data sources",
  tables: "Table view",
};

const viewFromHash = (): View => {
  const view = window.location.hash.replace(/^#\/?/, "");
  return navItems.some((item) => item.id === view) ? (view as View) : "overview";
};

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const integer = new Intl.NumberFormat("en-US");
const percentChange = (value: number, prior: number) =>
  prior ? ((value - prior) / prior) * 100 : 0;
const elapsed = (timestamp: number) => {
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
};

function MetricCard({
  label,
  value,
  delta,
  context,
  positive,
}: {
  label: string;
  value: string;
  delta: string;
  context: string;
  positive: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)] sm:p-5">
      <div className="text-[10px] font-bold uppercase tracking-[.12em] text-[#7a8287]">
        {label}
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="text-[26px] font-bold tracking-[-0.045em] text-[#142737] sm:text-[30px]">
          {value}
        </div>
        <span
          className={cn(
            "mb-1 flex items-center gap-0.5 text-[11px] font-bold",
            positive ? "text-[#278255]" : "text-[#c75940]",
          )}
        >
          {positive ? (
            <ArrowUpRight className="size-3.5" />
          ) : (
            <ArrowDownRight className="size-3.5" />
          )}
          {delta}
        </span>
      </div>
      <div className="mt-1 text-[10px] text-[#8b9195]">{context}</div>
    </div>
  );
}

function Sidebar({
  open,
  onClose,
  activeView,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  activeView: View;
  onNavigate: (view: View) => void;
}) {
  const navigate = (view: View) => {
    onNavigate(view);
    onClose();
  };

  return (
    <>
      {open && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-[#0d1924]/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[218px] flex-col bg-[#101f2e] text-white transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-[68px] items-center justify-between border-b border-white/8 px-5">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-lg bg-[#008088]">
              <Command className="size-[17px]" strokeWidth={2.4} />
            </div>
            <div>
              <div className="text-[15px] font-bold tracking-[-0.02em]">Q-Dash</div>
              <div className="text-[9px] font-semibold uppercase tracking-[.18em] text-white/40">
                Data intelligence
              </div>
            </div>
          </div>
          <button className="lg:hidden" onClick={onClose}>
            <X className="size-5 text-white/70" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={cn(
                "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors",
                activeView === item.id
                  ? "bg-white/[.09] text-white"
                  : "text-white/55 hover:bg-white/[.05] hover:text-white/90",
              )}
            >
              <item.icon
                className={cn(
                  "size-[17px]",
                  activeView === item.id ? "text-[#47c4c3]" : "text-white/38",
                )}
              />
              {item.name}
            </button>
          ))}
        </nav>

      </aside>
    </>
  );
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState<View>(viewFromHash);
  const [expandedWebhook, setExpandedWebhook] = useState<string | null>(null);
  const { dashboard, events: recentEvents } = useRuntimeData();

  useEffect(() => {
    const syncView = () => setActiveView(viewFromHash());
    window.addEventListener("hashchange", syncView);
    return () => window.removeEventListener("hashchange", syncView);
  }, []);

  const weeks = dashboard.weeks.filter((week) => week.eventCount > 0);
  const emptyWeek = dashboard.weeks[0]!;
  const latest = weeks.at(-1) ?? emptyWeek;
  const prior = weeks.at(-2) ?? latest;
  const totalTrials = weeks.reduce((sum, week) => sum + week.trials, 0);
  const totalPaid = weeks.reduce((sum, week) => sum + week.paid, 0);
  const priorTrials = weeks.slice(0, -1).reduce((sum, week) => sum + week.trials, 0);
  const priorPaid = weeks.slice(0, -1).reduce((sum, week) => sum + week.paid, 0);
  const conversion = (totalPaid / Math.max(totalTrials, 1)) * 100;
  const priorConversion = (priorPaid / Math.max(priorTrials, 1)) * 100;
  const conversionDelta = conversion - priorConversion;
  const mrrDelta = percentChange(latest.mrr, prior.mrr);
  const activeByWeek = weeks.map((_, index) =>
    weeks.slice(0, index + 1).reduce((sum, week) => sum + week.paid - week.churned, 0),
  );
  const activeCustomers = activeByWeek.at(-1) ?? 0;
  const priorActiveCustomers = activeByWeek.at(-2) ?? 0;
  const activeCustomersDelta = percentChange(
    activeCustomers,
    priorActiveCustomers,
  );
  const trialsDelta = percentChange(latest.trials, prior.trials);
  const churn = (latest.churned / Math.max(activeCustomers + latest.churned, 1)) * 100;
  const priorChurn = (prior.churned / Math.max(priorActiveCustomers + prior.churned, 1)) * 100;
  const churnDelta = churn - priorChurn;
  const arpu = latest.mrr / Math.max(activeCustomers, 1);
  const priorArpu = prior.mrr / Math.max(priorActiveCustomers, 1);
  const arpuDelta = percentChange(arpu, priorArpu);
  const navigate = (view: View) => {
    if (view === activeView) return;
    setActiveView(view);
    window.location.hash = `/${view}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f2f1ed]">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeView={activeView}
        onNavigate={navigate}
      />

      <main className="min-h-screen lg:ml-[218px]">
        <header className="sticky top-0 z-30 border-b border-[#dcddd8] bg-[#f7f6f2]/92 backdrop-blur-xl">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 xl:px-8">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <span className="text-lg font-bold tracking-[-0.025em] text-[#142737]">
              {viewTitles[activeView]}
            </span>
          </div>
          <DemoDataControls />
        </header>

        <div className="mx-auto max-w-[1320px] p-4 sm:p-6 xl:px-8 xl:py-7">
          {activeView === "overview" ? (
            <>
              <section className="mb-5 flex items-center justify-between gap-3">
                <span className="hidden text-[10px] text-[#8b9195] sm:block">
                  Updated {elapsed(dashboard.config.updatedAt)}
                </span>
                <div className="ml-auto flex h-9 items-center gap-2 rounded-lg border border-[#d8dad5] bg-white px-3 text-[11px] font-semibold text-[#53636c]">
                  <CalendarDays className="size-4 text-[#008088]" />
                  14-week scenario replay
                </div>
              </section>

              <section className="grid gap-3 sm:grid-cols-3">
                <MetricCard
                  label="Monthly recurring revenue"
                  value={money.format(latest.mrr)}
                  delta={`${Math.abs(mrrDelta).toFixed(1)}%`}
                  context={`vs. ${money.format(prior.mrr)} prior week`}
                  positive={mrrDelta >= 0}
                />
                <MetricCard
                  label="Active customers"
                  value={integer.format(activeCustomers)}
                  delta={`${Math.abs(activeCustomersDelta).toFixed(1)}%`}
                  context={`vs. ${integer.format(priorActiveCustomers)} prior week`}
                  positive={activeCustomersDelta >= 0}
                />
                <MetricCard
                  label="New trials"
                  value={integer.format(latest.trials)}
                  delta={`${Math.abs(trialsDelta).toFixed(1)}%`}
                  context={`vs. ${integer.format(prior.trials)} prior week`}
                  positive={trialsDelta >= 0}
                />
                <MetricCard
                  label="Trial to paid"
                  value={`${conversion.toFixed(1)}%`}
                  delta={`${Math.abs(conversionDelta).toFixed(1)}pp`}
                  context={`${integer.format(latest.paid)} of ${integer.format(latest.trials)} trials converted`}
                  positive={conversionDelta >= 0}
                />
                <MetricCard
                  label="Weekly churn"
                  value={`${churn.toFixed(1)}%`}
                  delta={`${Math.abs(churnDelta).toFixed(1)}pp`}
                  context={`Target below ${dashboard.config.churnTarget.toFixed(1)}%`}
                  positive={churnDelta <= 0}
                />
                <MetricCard
                  label="ARPU"
                  value={money.format(arpu)}
                  delta={`${Math.abs(arpuDelta).toFixed(1)}%`}
                  context={`vs. ${money.format(priorArpu)} prior week`}
                  positive={arpuDelta >= 0}
                />
              </section>

              <section className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,.7fr)]">
                <MultiMetricChart dashboard={dashboard} onOpenKpis={() => navigate("kpis")} />

                <div className="rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)] sm:p-5">
                  <div className="mb-4 flex items-start justify-between">
                    <div>
                      <h2 className="text-sm font-bold">Data freshness</h2>
                      <p className="mt-1 text-[11px] text-[#858c91]">Webhook ingestion status</p>
                    </div>
                    <Activity className="size-4 text-[#008088]" />
                  </div>
                  <div className="divide-y divide-[#eeeeea]">
                    {dashboard.sources.map((source) => (
                      <button
                        key={source.key}
                        onClick={() => navigate("sources")}
                        className="flex w-full items-center gap-3 py-3 text-left first:pt-1 last:pb-1"
                      >
                        <div
                          className="grid size-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold text-white"
                          style={{ background: source.color }}
                        >
                          {source.initial}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold">{source.name}</div>
                          <div className="mt-0.5 truncate text-[9px] text-[#92989c]">{source.detail}</div>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center justify-end gap-1 text-[9px] font-bold text-[#278255]">
                            <span className="size-1.5 rounded-full bg-[#3db477]" />
                            {source.status}
                          </div>
                          <div className="mt-1 text-[9px] text-[#92989c]">{elapsed(source.lastEventAt)}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 rounded-lg bg-[#f4f6f3] p-3 text-[10px] leading-4 text-[#657078]">
                    <b className="text-[#304652]">One customer identity</b> joins GHL contacts, product activity, and Stripe subscriptions before metrics are calculated.
                  </div>
                </div>
              </section>

              <section className="mt-3 overflow-hidden rounded-xl border border-[#deded8] bg-white shadow-[0_1px_2px_rgba(20,32,44,.04)]">
                <div className="border-b border-[#e9e9e5] px-4 py-4 sm:px-5">
                  <h2 className="text-sm font-bold">Conversion by acquisition motion</h2>
                  <p className="mt-1 text-[11px] text-[#858c91]">Same metric, segmented by original GHL attribution</p>
                </div>
                <div className="divide-y divide-[#eeeeea] sm:hidden">
                  {dashboard.channels.map((channel) => (
                    <div key={channel.key} className="flex items-center justify-between p-4">
                      <div>
                        <div className="text-[11px] font-bold">{channel.name}</div>
                        <div className="mt-1 text-[9px] text-[#92989c]">{integer.format(channel.trials)} trials</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold">{((channel.paid / Math.max(channel.trials, 1)) * 100).toFixed(1)}%</div>
                        <div className="text-[9px] text-[#92989c]">{integer.format(channel.paid)} paid</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full min-w-[620px] text-left">
                    <thead>
                      <tr className="border-b border-[#eeeeea] text-[9px] font-bold uppercase tracking-[.08em] text-[#959b9e]">
                        <th className="px-5 py-3">Acquisition motion</th>
                        <th className="px-3 py-3">Trials</th>
                        <th className="px-3 py-3">Paid within 30d</th>
                        <th className="px-3 py-3">Conversion</th>
                        <th className="px-5 py-3 text-right">Current MRR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboard.channels.map((channel) => (
                        <tr key={channel.key} className="border-b border-[#f0f0ec] last:border-0">
                          <td className="px-5 py-3.5 text-[11px] font-semibold">{channel.name}</td>
                          <td className="px-3 py-3.5 text-[11px] text-[#657078]">{integer.format(channel.trials)}</td>
                          <td className="px-3 py-3.5 text-[11px] text-[#657078]">{integer.format(channel.paid)}</td>
                          <td className="px-3 py-3.5 text-[11px] font-bold">{((channel.paid / Math.max(channel.trials, 1)) * 100).toFixed(1)}%</td>
                          <td className="px-5 py-3.5 text-right text-[11px] font-bold">{money.format(channel.mrr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="mt-3 overflow-hidden rounded-xl border border-[#deded8] bg-white shadow-[0_1px_2px_rgba(20,32,44,.04)]">
                <div className="flex items-start justify-between gap-4 border-b border-[#e9e9e5] px-4 py-4 sm:px-5">
                  <div>
                    <h2 className="text-sm font-bold">Latest webhooks</h2>
                    <p className="mt-1 text-[11px] text-[#858c91]">
                      Most recent events received from connected systems
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("sources")}
                    className="shrink-0 text-[10px] font-bold text-[#00777e] hover:text-[#005f65]"
                  >
                    View all
                  </button>
                </div>
                <div className="divide-y divide-[#eeeeea]">
                  {recentEvents.slice(0, 8).map((event) => (
                    <WebhookEventRow
                      key={event._id}
                      event={event}
                      expanded={expandedWebhook === event._id}
                      onToggle={() => setExpandedWebhook(expandedWebhook === event._id ? null : event._id)}
                    />
                  ))}
                  {!recentEvents.length && (
                    <p className="px-4 py-5 text-[10px] text-[#91979a] sm:px-5">
                      No recent data activity.
                    </p>
                  )}
                </div>
              </section>
            </>
          ) : activeView === "customers" ? (
            <CustomerInspector />
          ) : activeView === "tables" ? (
            <TableView />
          ) : (
            <WorkspaceView
              view={activeView}
              dashboard={dashboard}
              events={recentEvents}
            />
          )}

        </div>
      </main>
    </div>
  );
}
