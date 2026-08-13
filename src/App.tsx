import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useQuery } from "convex/react";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  CircleUserRound,
  Clock3,
  Command,
  Database,
  Filter,
  Gauge,
  LayoutDashboard,
  Link2,
  Menu,
  MousePointer2,
  Search,
  Sparkles,
  Users,
  Workflow,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "./components/ui/badge";
import { Button } from "./components/ui/button";
import { WorkspaceView, type View } from "./components/workspace-view";
import { cn } from "./lib/utils";
import { api } from "../convex/_generated/api";

const navItems = [
  { id: "overview" as const, name: "Overview", icon: LayoutDashboard },
  { id: "kpis" as const, name: "KPI Explorer", icon: Gauge },
  { id: "customers" as const, name: "Accounts", icon: Users },
  { id: "revenue" as const, name: "Revenue", icon: BarChart3 },
  { id: "journeys" as const, name: "Trial journeys", icon: Workflow },
];

const viewTitles: Record<View, string> = {
  overview: "Executive overview",
  kpis: "KPI Explorer",
  customers: "Accounts",
  revenue: "Revenue",
  journeys: "Trial journeys",
  sources: "Data sources",
  events: "Event stream",
};

type Range = "6 months" | "12 months";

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
  if (seconds < 60) return `${seconds} sec ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  return `${Math.floor(seconds / 3600)} hr ago`;
};

function MetricCard({
  label,
  value,
  delta,
  sub,
  positive = true,
  delay,
}: {
  label: string;
  value: string;
  delta: string;
  sub: string;
  positive?: boolean;
  delay?: string;
}) {
  return (
    <div
      className={cn(
        "enter-up min-w-0 rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)]",
        delay,
      )}
    >
      <div className="mb-3">
        <span className="text-[12px] font-semibold tracking-[0.02em] text-[#717980]">
          {label}
        </span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="text-[25px] font-bold tracking-[-0.04em] text-[#142737]">
            {value}
          </div>
          <div className="mt-1 text-[11px] text-[#8b9195]">{sub}</div>
        </div>
        <span
          className={cn(
            "mb-1 flex items-center gap-0.5 rounded-md px-1.5 py-1 text-[11px] font-bold",
            positive
              ? "bg-[#e9f6ef] text-[#278255]"
              : "bg-[#fff0ed] text-[#cf593e]",
          )}
        >
          {positive ? (
            <ArrowUpRight className="size-3" />
          ) : (
            <ArrowDownRight className="size-3" />
          )}
          {delta}
        </span>
      </div>
    </div>
  );
}

function Sidebar({
  open,
  onClose,
  pipelineHealth,
  activeView,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  pipelineHealth: number;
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
          "fixed inset-y-0 left-0 z-50 flex w-[226px] flex-col bg-[#101f2e] text-white transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-[72px] items-center justify-between border-b border-white/8 px-5">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-lg bg-[#008088] shadow-[0_5px_16px_rgba(0,128,136,.28)]">
              <Command className="size-[17px]" strokeWidth={2.4} />
            </div>
            <div>
              <div className="text-[15px] font-bold tracking-[-0.02em]">
                Q-Dash
              </div>
              <div className="text-[9px] font-semibold uppercase tracking-[.2em] text-white/40">
                Growth intelligence
              </div>
            </div>
          </div>
          <button className="lg:hidden" onClick={onClose}>
            <X className="size-5 text-white/70" />
          </button>
        </div>
        <div className="flex-1 px-3 py-5">
          <div className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[.18em] text-white/30">
            Workspace
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.name}
                onClick={() => navigate(item.id)}
                className={cn(
                  "group flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors",
                  activeView === item.id
                    ? "bg-white/[.09] text-white"
                    : "text-white/55 hover:bg-white/[.05] hover:text-white/90",
                )}
              >
                <item.icon
                  className={cn(
                    "size-[17px]",
                    activeView === item.id
                      ? "text-[#47c4c3]"
                      : "text-white/38 group-hover:text-white/70",
                  )}
                />
                {item.name}
              </button>
            ))}
          </nav>
          <div className="mb-2 mt-7 px-3 text-[9px] font-bold uppercase tracking-[.18em] text-white/30">
            Data
          </div>
          <nav className="space-y-1">
            <button
              onClick={() => navigate("sources")}
              className={cn(
                "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium hover:bg-white/[.05]",
                activeView === "sources"
                  ? "bg-white/[.09] text-white"
                  : "text-white/55",
              )}
            >
              <Database
                className={cn(
                  "size-[17px]",
                  activeView === "sources" ? "text-[#47c4c3]" : "text-white/38",
                )}
              />
              Data sources
              <span className="ml-auto size-1.5 rounded-full bg-[#4dc386] shadow-[0_0_7px_#4dc386]" />
            </button>
            <button
              onClick={() => navigate("events")}
              className={cn(
                "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium hover:bg-white/[.05]",
                activeView === "events"
                  ? "bg-white/[.09] text-white"
                  : "text-white/55",
              )}
            >
              <Activity
                className={cn(
                  "size-[17px]",
                  activeView === "events" ? "text-[#47c4c3]" : "text-white/38",
                )}
              />
              Event stream
            </button>
          </nav>
        </div>
        <div className="mx-3 mb-3 rounded-xl border border-white/[.08] bg-white/[.04] p-3">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-white/70">
            <Zap className="size-3.5 text-[#ff896e]" />
            Pipeline health
          </div>
          <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#4dc386]"
              style={{ width: `${pipelineHealth}%` }}
            />
          </div>
          <div className="flex justify-between text-[9px] text-white/35">
            <span>All systems operational</span>
            <span>{pipelineHealth.toFixed(1)}%</span>
          </div>
        </div>
        <div className="flex h-[66px] w-full items-center gap-3 border-t border-white/8 px-4 text-left">
          <div className="grid size-8 place-items-center rounded-full bg-[#b9dfdf] text-xs font-bold text-[#005e64]">
            RE
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-semibold">Growth Ops</div>
            <div className="text-[10px] text-white/38">Q-Dash team</div>
          </div>
        </div>
      </aside>
    </>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; dataKey: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[#d9dad5] bg-white p-3 shadow-xl">
      <div className="mb-1 text-[11px] font-semibold text-[#737b82]">
        {label} cohort
      </div>
      <div className="text-sm font-bold text-[#172838]">
        {payload[0]?.value}% conversion
      </div>
    </div>
  );
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [range, setRange] = useState<Range>("6 months");
  const [activeView, setActiveView] = useState<View>("overview");
  const [segment, setSegment] = useState("all");
  const [notificationsRead, setNotificationsRead] = useState(false);
  const dashboard = useQuery(api.dashboard.get);
  const recentEvents =
    useQuery(api.dashboard.recentEvents, { limit: 50 }) ?? [];
  const customers = useQuery(api.dashboard.customers, { limit: 200 }) ?? [];

  if (!dashboard) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f2f1ed]">
        <div className="text-center">
          <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-2 border-[#d7d7d1] border-t-[#008088]" />
          <p className="text-xs font-semibold text-[#68737b]">
            Preparing the data warehouse…
          </p>
        </div>
      </div>
    );
  }

  const months =
    range === "6 months" ? dashboard.months.slice(-6) : dashboard.months;
  const latest = dashboard.months.at(-1)!;
  const prior = dashboard.months.at(-2) ?? latest;
  const selectedChannel = dashboard.channels.find(
    (channel) => channel.key === segment,
  );
  const visibleMrr = selectedChannel?.mrr ?? latest.mrr;
  const visiblePriorMrr = selectedChannel?.priorMrr ?? prior.mrr;
  const visibleTrials = selectedChannel?.trials ?? latest.trials;
  const visiblePaid = selectedChannel?.paid ?? latest.paid;
  const visibleLeads = selectedChannel?.leads ?? latest.leads;
  const currentConversion = visibleTrials
    ? (visiblePaid / visibleTrials) * 100
    : 0;
  const priorConversion = prior.trials ? (prior.paid / prior.trials) * 100 : 0;
  const conversionDelta = currentConversion - priorConversion;
  const activeDelta = percentChange(
    dashboard.config.activeCustomers,
    dashboard.config.priorActiveCustomers,
  );
  const churnRate = dashboard.config.activeCustomers
    ? (latest.churned / dashboard.config.activeCustomers) * 100
    : 0;
  const chartData = months.map((month) => ({
    month: month.label,
    rate: Number(((month.paid / Math.max(month.trials, 1)) * 100).toFixed(1)),
    target: dashboard.config.conversionTarget,
    trials: month.trials,
  }));
  const funnelData = [
    { name: "Marketing leads", value: visibleLeads, color: "#19364c" },
    { name: "Investor trials", value: visibleTrials, color: "#2f6075" },
    {
      name: "Product activated",
      value: selectedChannel
        ? Math.round(
            (visibleTrials * latest.activated) / Math.max(latest.trials, 1),
          )
        : latest.activated,
      color: "#e59b5e",
    },
    { name: "Paid accounts", value: visiblePaid, color: "#008088" },
  ];
  const channelMrr = dashboard.channels.reduce(
    (sum, channel) => sum + channel.mrr,
    0,
  );
  const revenueData = dashboard.channels.map((channel) => ({
    name: channel.name,
    value: channelMrr ? (channel.mrr / channelMrr) * 100 : 0,
    fill: channel.color,
  }));
  const totalTrials = months.reduce((sum, month) => sum + month.trials, 0);
  const totalNewMrr = Math.max(0, latest.mrr - prior.mrr);
  const notifications = [
    ...recentEvents
      .filter((event) => event.status === "rejected")
      .slice(0, 3)
      .map((event) => ({
        id: event._id,
        title: "Webhook rejected",
        detail: `${event.source} · ${event.type}`,
        tone: "error",
      })),
    ...dashboard.sources
      .filter((source) => source.status !== "healthy")
      .map((source) => ({
        id: source.key,
        title: `${source.name} is ${source.status}`,
        detail: `Last event ${elapsed(source.lastEventAt)}`,
        tone: "warning",
      })),
    {
      id: "conversion",
      title:
        conversionDelta >= 0
          ? "Conversion is improving"
          : "Conversion needs attention",
      detail: `${Math.abs(conversionDelta).toFixed(1)}pp ${conversionDelta >= 0 ? "above" : "below"} last month`,
      tone: conversionDelta >= 0 ? "success" : "warning",
    },
  ];
  const navigate = (view: View) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f2f1ed]">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pipelineHealth={dashboard.config.pipelineHealth}
        activeView={activeView}
        onNavigate={navigate}
      />
      <main className="min-h-screen lg:ml-[226px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#dcddd8] bg-[#f7f6f2]/90 px-4 backdrop-blur-xl sm:px-6 xl:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <div className="hidden items-center gap-2 text-[12px] text-[#81878c] sm:flex">
              <button
                onClick={() => navigate("overview")}
                className="hover:text-[#008088]"
              >
                Workspace
              </button>
              <ChevronRight className="size-3" />
              <span className="font-semibold text-[#263744]">
                {viewTitles[activeView]}
              </span>
            </div>
            <div className="text-sm font-bold sm:hidden">
              {viewTitles[activeView]}
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden h-8 items-center gap-2 rounded-full border border-[#d8dad5] bg-white px-3 text-[10px] font-bold text-[#5c676f] sm:flex">
              <span className="size-1.5 rounded-full bg-[#37ab72] shadow-[0_0_5px_#37ab72]" />
              SYNCED
            </div>
            <DropdownMenu.Root
              onOpenChange={(open) => {
                if (open) setNotificationsRead(true);
              }}
            >
              <DropdownMenu.Trigger asChild>
                <Button
                  aria-label="Notifications"
                  variant="ghost"
                  size="icon"
                  className="relative size-9"
                >
                  <Bell className="size-[17px]" />
                  {!notificationsRead && (
                    <span className="absolute right-2 top-2 size-1.5 rounded-full border border-[#f7f6f2] bg-[#008088]" />
                  )}
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="z-[60] w-[320px] rounded-xl border border-[#dadbd6] bg-white p-2 shadow-2xl"
                >
                  <div className="flex items-center justify-between px-2 py-2">
                    <span className="text-xs font-bold">Notifications</span>
                    <Badge>{notifications.length}</Badge>
                  </div>
                  <div className="space-y-1">
                    {notifications.map((item) => (
                      <DropdownMenu.Item
                        key={item.id}
                        onSelect={() =>
                          item.id === "conversion"
                            ? navigate("kpis")
                            : navigate("events")
                        }
                        className="flex cursor-pointer gap-3 rounded-lg p-2.5 outline-none hover:bg-[#f5f5f1]"
                      >
                        <span
                          className={cn(
                            "mt-1 size-2 shrink-0 rounded-full",
                            item.tone === "error"
                              ? "bg-[#dc6046]"
                              : item.tone === "warning"
                                ? "bg-[#dfa054]"
                                : "bg-[#3db477]",
                          )}
                        />
                        <div>
                          <div className="text-[11px] font-bold">
                            {item.title}
                          </div>
                          <div className="mt-0.5 text-[10px] text-[#858c91]">
                            {item.detail}
                          </div>
                        </div>
                      </DropdownMenu.Item>
                    ))}
                  </div>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <div className="mx-1 h-5 w-px bg-[#dadbd6]" />
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button variant="ghost" className="h-9 px-2 sm:px-3">
                  <div className="grid size-6 place-items-center rounded-full bg-[#b9dfdf] text-[9px] font-bold text-[#005e64]">
                    RE
                  </div>
                  <span className="hidden text-xs sm:inline">Growth Ops</span>
                  <ChevronDown className="hidden size-3 sm:block" />
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="z-[60] min-w-[190px] rounded-lg border border-[#dadbd6] bg-white p-1.5 shadow-xl"
                >
                  <div className="border-b border-[#eeeeea] px-2 py-2">
                    <div className="text-[11px] font-bold">Growth Ops</div>
                    <div className="text-[9px] text-[#8b9296]">
                      Q-Dash team
                    </div>
                  </div>
                  <DropdownMenu.Item
                    onSelect={() => navigate("sources")}
                    className="mt-1 flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs outline-none hover:bg-[#f2f2ee]"
                  >
                    <Database className="size-3.5" />
                    Data connections
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] p-4 sm:p-6 xl:px-8 xl:py-7">
          {activeView === "overview" ? (
            <>
              <section className="enter-up mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <Badge className="border-[#b9dfdf] bg-[#eaf7f6] text-[#00727a]">
                      <Database className="mr-1 size-3" />
                      Investor account intelligence
                    </Badge>
                    <span className="text-[10px] text-[#8b9195]">
                      Last updated {elapsed(dashboard.config.updatedAt)}
                    </span>
                  </div>
                  <h1 className="text-[28px] font-bold tracking-[-0.045em] text-[#142737] sm:text-[32px]">
                    Growth command center
                  </h1>
                  <p className="mt-1 text-[13px] text-[#737d84]">
                    REsimpli trial conversion is{" "}
                    <b
                      className={
                        conversionDelta >= 0
                          ? "text-[#278255]"
                          : "text-[#cf593e]"
                      }
                    >
                      {conversionDelta >= 0 ? "up" : "down"}{" "}
                      {Math.abs(conversionDelta).toFixed(1)}pp
                    </b>{" "}
                    this month across investor accounts.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger asChild>
                      <Button variant="outline">
                        <Filter className="size-4" />
                        {selectedChannel?.name ?? "All growth motions"}
                        <ChevronDown className="size-3.5" />
                      </Button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Content
                        sideOffset={6}
                        align="start"
                        className="z-50 min-w-48 rounded-lg border border-[#dadbd6] bg-white p-1 shadow-xl"
                      >
                        <DropdownMenu.Item
                          onSelect={() => setSegment("all")}
                          className="flex cursor-pointer items-center justify-between rounded-md px-3 py-2 text-xs font-medium outline-none hover:bg-[#f2f2ee]"
                        >
                          All growth motions
                          {segment === "all" && (
                            <Check className="size-3.5 text-[#ee684a]" />
                          )}
                        </DropdownMenu.Item>
                        {dashboard.channels.map((channel) => (
                          <DropdownMenu.Item
                            key={channel.key}
                            onSelect={() => setSegment(channel.key)}
                            className="flex cursor-pointer items-center justify-between rounded-md px-3 py-2 text-xs font-medium outline-none hover:bg-[#f2f2ee]"
                          >
                            {channel.name}
                            {segment === channel.key && (
                              <Check className="size-3.5 text-[#ee684a]" />
                            )}
                          </DropdownMenu.Item>
                        ))}
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>
                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger asChild>
                      <Button variant="outline">
                        <CalendarDays className="size-4" />
                        Last {range}
                        <ChevronDown className="size-3.5" />
                      </Button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Content
                        sideOffset={6}
                        align="end"
                        className="z-50 min-w-40 rounded-lg border border-[#dadbd6] bg-white p-1 shadow-xl"
                      >
                        {(["6 months", "12 months"] as Range[]).map((item) => (
                          <DropdownMenu.Item
                            key={item}
                            onSelect={() => setRange(item)}
                            className="flex cursor-pointer items-center justify-between rounded-md px-3 py-2 text-xs font-medium outline-none hover:bg-[#f2f2ee]"
                          >
                            Last {item}
                            {range === item && (
                              <Check className="size-3.5 text-[#ee684a]" />
                            )}
                          </DropdownMenu.Item>
                        ))}
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>
                </div>
              </section>

              <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <MetricCard
                  label="MONTHLY RECURRING REVENUE"
                  value={money.format(visibleMrr)}
                  delta={`${Math.abs(percentChange(visibleMrr, visiblePriorMrr)).toFixed(1)}%`}
                  sub={`vs. ${money.format(visiblePriorMrr)} prior period`}
                  positive={visibleMrr >= visiblePriorMrr}
                />
                <MetricCard
                  label="TRIAL → PAID"
                  value={`${currentConversion.toFixed(1)}%`}
                  delta={`${Math.abs(conversionDelta).toFixed(1)}pp`}
                  sub={`${integer.format(visibleTrials)} trials · ${integer.format(visiblePaid)} converted`}
                  positive={conversionDelta >= 0}
                  delay="delay-1"
                />
                <MetricCard
                  label="ACTIVE INVESTOR ACCOUNTS"
                  value={integer.format(dashboard.config.activeCustomers)}
                  delta={`${Math.abs(activeDelta).toFixed(1)}%`}
                  sub={`${integer.format(dashboard.config.activeCustomers - dashboard.config.priorActiveCustomers)} net new this month`}
                  positive={activeDelta >= 0}
                  delay="delay-2"
                />
                <MetricCard
                  label="MONTHLY CHURN"
                  value={`${churnRate.toFixed(1)}%`}
                  delta={`${Math.abs(churnRate - dashboard.config.churnTarget).toFixed(1)}pp`}
                  sub={`Target is below ${dashboard.config.churnTarget.toFixed(1)}%`}
                  positive={churnRate <= dashboard.config.churnTarget}
                  delay="delay-3"
                />
              </section>

              <section className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,.75fr)]">
                <div className="enter-up delay-1 min-w-0 overflow-hidden rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)] sm:p-5">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold tracking-[-0.01em]">
                          Investor trial to paid
                        </h2>
                        <Badge className="border-[#d7e4de] bg-[#eef7f2] text-[#37805e]">
                          {conversionDelta >= 0 ? "+" : ""}
                          {conversionDelta.toFixed(1)}pp
                        </Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-[#858c91]">
                        Percentage of REsimpli trial accounts converting within
                        30 days
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] font-semibold text-[#69747b]">
                      <span className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-[#008088]" />
                        Conversion
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-px w-3 border-t border-dashed border-[#aeb4b5]" />
                        {dashboard.config.conversionTarget}% target
                      </span>
                    </div>
                  </div>
                  <div className="h-[245px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={chartData}
                        margin={{ top: 12, right: 4, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="conversionFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#008088"
                              stopOpacity={0.22}
                            />
                            <stop
                              offset="100%"
                              stopColor="#008088"
                              stopOpacity={0.01}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#eaebe7" vertical={false} />
                        <XAxis
                          dataKey="month"
                          axisLine={false}
                          tickLine={false}
                          dy={8}
                        />
                        <YAxis
                          domain={[20, 45]}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="target"
                          stroke="#a9b0b1"
                          strokeWidth={1}
                          strokeDasharray="5 5"
                          fill="none"
                          dot={false}
                        />
                        <Area
                          type="monotone"
                          dataKey="rate"
                          stroke="#008088"
                          strokeWidth={2.5}
                          fill="url(#conversionFill)"
                          activeDot={{
                            r: 5,
                            fill: "#008088",
                            stroke: "#fff",
                            strokeWidth: 3,
                          }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[#efefeb] pt-3 text-[10px] text-[#858c91]">
                    <span>
                      Based on {integer.format(totalTrials)} investor trials
                    </span>
                    <span className="flex items-center gap-1 font-bold text-[#314a5a]">
                      Live from Convex <Activity className="size-3" />
                    </span>
                  </div>
                </div>

                <div className="enter-up delay-2 rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)] sm:p-5">
                  <div className="mb-5 flex items-start justify-between">
                    <div>
                      <h2 className="text-sm font-bold">Conversion funnel</h2>
                      <p className="mt-1 text-[11px] text-[#858c91]">
                        Current month · {selectedChannel?.name ?? "All growth motions"}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate("journeys")}
                    >
                      Trial journeys
                      <ArrowRight className="size-3" />
                    </Button>
                  </div>
                  <div className="space-y-3.5">
                    {funnelData.map((stage, index) => (
                      <div key={stage.name}>
                        <div className="mb-1.5 flex items-end justify-between">
                          <span className="text-[11px] font-semibold text-[#536069]">
                            {stage.name}
                          </span>
                          <div className="text-right">
                            <span className="text-xs font-bold">
                              {stage.value.toLocaleString()}
                            </span>
                            {index > 0 && (
                              <span className="ml-1.5 text-[9px] text-[#9ba0a3]">
                                {Math.round(
                                  (stage.value / funnelData[index - 1].value) *
                                    100,
                                )}
                                %
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-sm bg-[#eff0ec]">
                          <div
                            className="h-full rounded-sm transition-all duration-700"
                            style={{
                              width: `${(stage.value / Math.max(funnelData[0].value, 1)) * 100}%`,
                              background: stage.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 rounded-lg border border-[#efddd7] bg-[#fff7f4] p-3">
                    <div className="flex gap-2">
                      <Activity className="mt-0.5 size-3.5 shrink-0 text-[#e46346]" />
                      <div>
                        <div className="text-[10px] font-bold text-[#a34733]">
                          Data insight
                        </div>
                        <p className="mt-1 text-[10px] leading-4 text-[#7c625b]">
                          {dashboard.config.insight}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(420px,1fr)]">
                <div className="rounded-xl border border-[#deded8] bg-white shadow-[0_1px_2px_rgba(20,32,44,.04)]">
                  <div className="flex items-center justify-between border-b border-[#e9e9e5] px-4 py-4 sm:px-5">
                    <div>
                      <h2 className="text-sm font-bold">
                        Growth motion performance
                      </h2>
                      <p className="mt-1 text-[11px] text-[#858c91]">
                        Investor account conversion and MRR by acquisition
                        motion
                      </p>
                    </div>
                    <button
                      onClick={() => navigate("revenue")}
                      className="flex items-center gap-1 text-[10px] font-bold text-[#3d5869] hover:text-[#008088]"
                    >
                      View report
                      <ArrowRight className="size-3" />
                    </button>
                  </div>
                  <div className="divide-y divide-[#eeeeea] sm:hidden">
                    {dashboard.channels.map((row) => {
                      const trend = percentChange(row.mrr, row.priorMrr);
                      return (
                        <div key={row.key} className="p-4">
                          <div className="mb-3 flex items-center gap-2.5">
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ background: row.color }}
                            />
                            <span className="text-[13px] font-bold">
                              {row.name}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                            <div>
                              <div className="text-[9px] font-bold uppercase tracking-[.08em] text-[#959b9e]">
                                Leads
                              </div>
                              <div className="mt-1 text-xs font-semibold text-[#536069]">
                                {integer.format(row.leads)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] font-bold uppercase tracking-[.08em] text-[#959b9e]">
                                Trials
                              </div>
                              <div className="mt-1 text-xs font-semibold text-[#536069]">
                                {integer.format(row.trials)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] font-bold uppercase tracking-[.08em] text-[#959b9e]">
                                Trial → paid
                              </div>
                              <div className="mt-1 text-xs font-bold">
                                {(
                                  (row.paid / Math.max(row.trials, 1)) *
                                  100
                                ).toFixed(1)}
                                %
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] font-bold uppercase tracking-[.08em] text-[#959b9e]">
                                MRR
                              </div>
                              <div className="mt-1 text-xs font-bold">
                                {money.format(row.mrr)}
                              </div>
                            </div>
                            <div className="col-span-2 flex items-center justify-between rounded-lg bg-[#f6f7f4] px-3 py-2">
                              <span className="text-[9px] font-bold uppercase tracking-[.08em] text-[#959b9e]">
                                MRR trend
                              </span>
                              <span
                                className={cn(
                                  "text-[11px] font-bold",
                                  trend > 0
                                    ? "text-[#278255]"
                                    : "text-[#cf593e]",
                                )}
                              >
                                {trend > 0 ? "+" : ""}
                                {trend.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="fine-scrollbar hidden overflow-x-auto sm:block">
                    <table className="w-full min-w-[610px] text-left">
                      <thead>
                        <tr className="border-b border-[#eeeeea] text-[9px] font-bold uppercase tracking-[.08em] text-[#959b9e]">
                          <th className="px-5 py-3">Growth motion</th>
                          <th className="px-3 py-3">Leads</th>
                          <th className="px-3 py-3">Trials</th>
                          <th className="px-3 py-3">Trial → paid</th>
                          <th className="px-3 py-3">New MRR</th>
                          <th className="px-5 py-3 text-right">Trend</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboard.channels.map((row) => {
                          const trend = percentChange(row.mrr, row.priorMrr);
                          return (
                            <tr
                              key={row.key}
                              className="border-b border-[#f0f0ec] last:border-0 hover:bg-[#fafaf7]"
                            >
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className="size-2 rounded-full"
                                    style={{ background: row.color }}
                                  />
                                  <span className="text-[11px] font-semibold">
                                    {row.name}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-3.5 text-[11px] text-[#657078]">
                                {integer.format(row.leads)}
                              </td>
                              <td className="px-3 py-3.5 text-[11px] text-[#657078]">
                                {integer.format(row.trials)}
                              </td>
                              <td className="px-3 py-3.5 text-[11px] font-bold">
                                {(
                                  (row.paid / Math.max(row.trials, 1)) *
                                  100
                                ).toFixed(1)}
                                %
                              </td>
                              <td className="px-3 py-3.5 text-[11px] font-bold">
                                {money.format(row.mrr)}
                              </td>
                              <td
                                className={cn(
                                  "px-5 py-3.5 text-right text-[10px] font-bold",
                                  trend > 0
                                    ? "text-[#278255]"
                                    : "text-[#cf593e]",
                                )}
                              >
                                {trend > 0 ? "+" : ""}
                                {trend.toFixed(1)}%
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[.8fr_1.2fr]">
                  <div className="rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)]">
                    <div>
                      <h2 className="text-sm font-bold">MRR mix</h2>
                      <p className="mt-1 text-[11px] text-[#858c91]">
                        {money.format(channelMrr)} total
                      </p>
                    </div>
                    <div className="relative mx-auto h-[145px] max-w-[190px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={revenueData}
                            dataKey="value"
                            innerRadius={43}
                            outerRadius={61}
                            paddingAngle={3}
                            stroke="none"
                          >
                            {revenueData.map((item) => (
                              <Cell key={item.name} fill={item.fill} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 grid place-items-center">
                        <div className="text-center">
                          <div className="text-lg font-bold">
                            {money.format(totalNewMrr)}
                          </div>
                          <div className="text-[8px] uppercase text-[#8d9498]">
                            net new MRR
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
                      {revenueData.map((item) => (
                        <div
                          key={item.name}
                          className="flex items-center gap-1.5 text-[9px] text-[#6e777d]"
                        >
                          <span
                            className="size-1.5 rounded-full"
                            style={{ background: item.fill }}
                          />
                          {item.name}
                          <b className="ml-auto text-[#354550]">
                            {item.value.toFixed(0)}%
                          </b>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)]">
                    <div className="mb-4 flex items-start justify-between">
                      <div>
                        <h2 className="text-sm font-bold">Connected sources</h2>
                        <p className="mt-1 text-[11px] text-[#858c91]">
                          Streaming into warehouse
                        </p>
                      </div>
                      <Link2 className="size-4 text-[#899196]" />
                    </div>
                    <div className="space-y-1">
                      {dashboard.sources.map((source) => (
                        <button
                          onClick={() => navigate("sources")}
                          key={source.name}
                          className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-[#f5f5f1]"
                        >
                          <div
                            className="grid size-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold text-white"
                            style={{ background: source.color }}
                          >
                            {source.initial}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[10px] font-bold">
                                {source.name}
                              </span>
                              <span
                                className={cn(
                                  "size-1.5 rounded-full",
                                  source.status === "healthy"
                                    ? "bg-[#3db477]"
                                    : "bg-[#d99b4d]",
                                )}
                              />
                            </div>
                            <div className="truncate text-[8px] text-[#92989c]">
                              {elapsed(source.lastEventAt)} ·{" "}
                              {integer.format(source.records)}
                            </div>
                          </div>
                          <ChevronRight className="size-3.5 text-[#b2b6b7]" />
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => navigate("events")}
                      className="mt-4 flex w-full items-center justify-center gap-1 border-t border-[#eeeeea] pt-3 text-[9px] font-bold text-[#435b69]"
                    >
                      <Activity className="size-3" />
                      View event stream
                    </button>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <WorkspaceView
              view={activeView}
              dashboard={dashboard}
              customers={customers}
              events={recentEvents}
              onNavigate={navigate}
            />
          )}
          <footer className="flex items-center justify-between px-1 py-5 text-[9px] text-[#989da0]">
            <span>Q-Dash growth warehouse · Updated continuously</span>
            <div className="flex gap-4">
              <span className="flex items-center gap-1">
                <Clock3 className="size-3" />
                UTC−04:00
              </span>
              <button
                onClick={() => navigate("events")}
                className="flex items-center gap-1 hover:text-[#008088]"
              >
                <Activity className="size-3" />
                {recentEvents.length} recent events
              </button>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
