import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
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
  MoreHorizontal,
  MousePointer2,
  Search,
  Settings,
  Sparkles,
  Users,
  Workflow,
  X,
  Zap,
} from "lucide-react"
import { useState } from "react"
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
} from "recharts"
import { Badge } from "./components/ui/badge"
import { Button } from "./components/ui/button"
import { cn } from "./lib/utils"

const conversionData = [
  { month: "Mar", rate: 31.8, target: 34, trials: 482 },
  { month: "Apr", rate: 33.2, target: 34, trials: 514 },
  { month: "May", rate: 32.5, target: 34, trials: 537 },
  { month: "Jun", rate: 35.7, target: 34, trials: 561 },
  { month: "Jul", rate: 36.9, target: 34, trials: 598 },
  { month: "Aug", rate: 38.4, target: 34, trials: 631 },
]

const longerConversionData = [
  { month: "Sep", rate: 27.2, target: 34, trials: 395 },
  { month: "Oct", rate: 28.6, target: 34, trials: 411 },
  { month: "Nov", rate: 30.1, target: 34, trials: 438 },
  { month: "Dec", rate: 29.4, target: 34, trials: 446 },
  { month: "Jan", rate: 30.8, target: 34, trials: 465 },
  { month: "Feb", rate: 31.1, target: 34, trials: 473 },
  ...conversionData,
]

const funnelData = [
  { name: "New leads", value: 3840, width: "100%", color: "#19364c" },
  { name: "Trials started", value: 2148, width: "79%", color: "#2f6075" },
  { name: "Activated", value: 1266, width: "58%", color: "#e59b5e" },
  { name: "Paid", value: 825, width: "39%", color: "#fa6f4e" },
]

const revenueData = [
  { name: "Paid social", value: 38, fill: "#ff6b4a" },
  { name: "Organic", value: 27, fill: "#17354a" },
  { name: "Referral", value: 20, fill: "#e4a05d" },
  { name: "Outbound", value: 15, fill: "#bac4c1" },
]

const channels = [
  { channel: "Paid social", leads: "1,426", trials: "842", rate: "41.8%", mrr: "$48,290", trend: 12.4 },
  { channel: "Organic search", leads: "938", trials: "579", rate: "39.2%", mrr: "$34,810", trend: 8.1 },
  { channel: "Partner referral", leads: "711", trials: "426", rate: "37.6%", mrr: "$25,640", trend: 4.6 },
  { channel: "Outbound", leads: "765", trials: "301", rate: "29.4%", mrr: "$18,720", trend: -2.8 },
]

const sources = [
  { name: "Stripe", detail: "Payments & subscriptions", color: "#635bff", initial: "S", synced: "32 sec ago", records: "48.2k" },
  { name: "GoHighLevel", detail: "Contacts & opportunities", color: "#31b26d", initial: "G", synced: "1 min ago", records: "92.8k" },
  { name: "Admin Panel", detail: "Product activity", color: "#172838", initial: "A", synced: "18 sec ago", records: "1.2m" },
]

const navItems = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "KPI Explorer", icon: Gauge },
  { name: "Customers", icon: Users },
  { name: "Revenue", icon: BarChart3 },
  { name: "Journeys", icon: Workflow },
]

type Range = "6 months" | "12 months"

function MetricCard({
  label,
  value,
  delta,
  sub,
  positive = true,
  delay,
}: {
  label: string
  value: string
  delta: string
  sub: string
  positive?: boolean
  delay?: string
}) {
  return (
    <div className={cn("enter-up min-w-0 rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)]", delay)}>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[12px] font-semibold tracking-[0.02em] text-[#717980]">{label}</span>
        <MoreHorizontal className="size-4 text-[#9aa0a4]" />
      </div>
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="text-[25px] font-bold tracking-[-0.04em] text-[#142737]">{value}</div>
          <div className="mt-1 text-[11px] text-[#8b9195]">{sub}</div>
        </div>
        <span className={cn("mb-1 flex items-center gap-0.5 rounded-md px-1.5 py-1 text-[11px] font-bold", positive ? "bg-[#e9f6ef] text-[#278255]" : "bg-[#fff0ed] text-[#cf593e]")}> 
          {positive ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{delta}
        </span>
      </div>
    </div>
  )
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {open && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-[#0d1924]/40 backdrop-blur-sm lg:hidden" onClick={onClose} />}
      <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-[226px] flex-col bg-[#101f2e] text-white transition-transform duration-300 lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex h-[72px] items-center justify-between border-b border-white/8 px-5">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-lg bg-[#ff6b4a] shadow-[0_5px_16px_rgba(255,107,74,.26)]"><Command className="size-[17px]" strokeWidth={2.4} /></div>
            <div><div className="text-[15px] font-bold tracking-[-0.02em]">Northstar</div><div className="text-[9px] font-semibold uppercase tracking-[.2em] text-white/40">Intelligence</div></div>
          </div>
          <button className="lg:hidden" onClick={onClose}><X className="size-5 text-white/70" /></button>
        </div>
        <div className="flex-1 px-3 py-5">
          <div className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[.18em] text-white/30">Workspace</div>
          <nav className="space-y-1">
            {navItems.map((item, index) => (
              <button key={item.name} onClick={onClose} className={cn("group flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors", index === 0 ? "bg-white/[.09] text-white" : "text-white/55 hover:bg-white/[.05] hover:text-white/90")}>
                <item.icon className={cn("size-[17px]", index === 0 ? "text-[#ff795b]" : "text-white/38 group-hover:text-white/70")} />
                {item.name}
                {item.name === "KPI Explorer" && <Badge className="ml-auto border-white/10 bg-white/5 px-1.5 text-[8px] text-white/50">BETA</Badge>}
              </button>
            ))}
          </nav>
          <div className="mb-2 mt-7 px-3 text-[9px] font-bold uppercase tracking-[.18em] text-white/30">Data</div>
          <nav className="space-y-1">
            <button className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-white/55 hover:bg-white/[.05]"><Database className="size-[17px] text-white/38" />Data sources<span className="ml-auto size-1.5 rounded-full bg-[#4dc386] shadow-[0_0_7px_#4dc386]" /></button>
            <button className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-white/55 hover:bg-white/[.05]"><Activity className="size-[17px] text-white/38" />Event stream</button>
          </nav>
        </div>
        <div className="mx-3 mb-3 rounded-xl border border-white/[.08] bg-white/[.04] p-3">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-white/70"><Zap className="size-3.5 text-[#ff896e]" />Pipeline health</div>
          <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[96%] rounded-full bg-[#4dc386]" /></div>
          <div className="flex justify-between text-[9px] text-white/35"><span>All systems operational</span><span>99.9%</span></div>
        </div>
        <div className="flex h-[66px] items-center gap-3 border-t border-white/8 px-4">
          <div className="grid size-8 place-items-center rounded-full bg-[#d8b38b] text-xs font-bold text-[#442c20]">AK</div>
          <div className="min-w-0 flex-1"><div className="truncate text-[12px] font-semibold">Alex Kim</div><div className="text-[10px] text-white/38">Data operations</div></div>
          <Settings className="size-4 text-white/30" />
        </div>
      </aside>
    </>
  )
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; dataKey: string }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-[#d9dad5] bg-white p-3 shadow-xl">
      <div className="mb-1 text-[11px] font-semibold text-[#737b82]">{label} cohort</div>
      <div className="text-sm font-bold text-[#172838]">{payload[0]?.value}% conversion</div>
    </div>
  )
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [range, setRange] = useState<Range>("6 months")
  const [live, setLive] = useState(true)
  const data = range === "6 months" ? conversionData : longerConversionData

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f2f1ed]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="min-h-screen lg:ml-[226px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#dcddd8] bg-[#f7f6f2]/90 px-4 backdrop-blur-xl sm:px-6 xl:px-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(true)}><Menu className="size-5" /></Button>
            <div className="hidden items-center gap-2 text-[12px] text-[#81878c] sm:flex"><span>Dashboards</span><ChevronRight className="size-3" /><span className="font-semibold text-[#263744]">Executive overview</span></div>
            <div className="text-sm font-bold sm:hidden">Executive overview</div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button onClick={() => setLive(!live)} className="hidden h-8 items-center gap-2 rounded-full border border-[#d8dad5] bg-white px-3 text-[10px] font-bold text-[#5c676f] sm:flex">
              <span className={cn("size-1.5 rounded-full", live ? "bg-[#37ab72] shadow-[0_0_5px_#37ab72]" : "bg-[#aeb3b1]")} />{live ? "LIVE" : "PAUSED"}
            </button>
            <Button variant="ghost" size="icon" className="relative size-9"><Bell className="size-[17px]" /><span className="absolute right-2 top-2 size-1.5 rounded-full border border-[#f7f6f2] bg-[#ff6b4a]" /></Button>
            <div className="mx-1 h-5 w-px bg-[#dadbd6]" />
            <Button variant="ghost" className="h-9 px-2 sm:px-3"><div className="grid size-6 place-items-center rounded-full bg-[#d9b690] text-[9px] font-bold">AK</div><span className="hidden text-xs sm:inline">Alex Kim</span><ChevronDown className="hidden size-3 sm:block" /></Button>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] p-4 sm:p-6 xl:px-8 xl:py-7">
          <section className="enter-up mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2"><Badge className="border-[#f0cbbf] bg-[#fff2ed] text-[#bf563e]"><Sparkles className="mr-1 size-3" />Unified intelligence</Badge><span className="text-[10px] text-[#8b9195]">Last synced 18 sec ago</span></div>
              <h1 className="text-[28px] font-bold tracking-[-0.045em] text-[#142737] sm:text-[32px]">Good morning, Alex.</h1>
              <p className="mt-1 text-[13px] text-[#737d84]">Your growth engine is healthy. Trial conversion is up <b className="text-[#278255]">5.2%</b> this month.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline"><Filter className="size-4" />All segments<ChevronDown className="size-3.5" /></Button>
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild><Button variant="outline"><CalendarDays className="size-4" />Last {range}<ChevronDown className="size-3.5" /></Button></DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content sideOffset={6} align="end" className="z-50 min-w-40 rounded-lg border border-[#dadbd6] bg-white p-1 shadow-xl">
                    {(["6 months", "12 months"] as Range[]).map((item) => <DropdownMenu.Item key={item} onSelect={() => setRange(item)} className="flex cursor-pointer items-center justify-between rounded-md px-3 py-2 text-xs font-medium outline-none hover:bg-[#f2f2ee]">Last {item}{range === item && <Check className="size-3.5 text-[#ee684a]" />}</DropdownMenu.Item>)}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
              <Button><Sparkles className="size-4" />Ask Northstar</Button>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <MetricCard label="MONTHLY RECURRING REVENUE" value="$127,460" delta="8.4%" sub="vs. $117,580 last month" />
            <MetricCard label="TRIAL → PAID" value="38.4%" delta="5.2%" sub="631 trials · 242 converted" delay="delay-1" />
            <MetricCard label="ACTIVE CUSTOMERS" value="1,842" delta="6.1%" sub="106 net new this month" delay="delay-2" />
            <MetricCard label="MONTHLY CHURN" value="2.7%" delta="0.4%" sub="Target is below 3.0%" positive={false} delay="delay-3" />
          </section>

          <section className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,.75fr)]">
            <div className="enter-up delay-1 min-w-0 overflow-hidden rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)] sm:p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><h2 className="text-sm font-bold tracking-[-0.01em]">Trial to paid conversion</h2><Badge className="border-[#d7e4de] bg-[#eef7f2] text-[#37805e]">+6.6pp</Badge></div>
                  <p className="mt-1 text-[11px] text-[#858c91]">Percentage of trial cohorts converting within 30 days</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-semibold text-[#69747b]"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#ff6b4a]" />Conversion</span><span className="flex items-center gap-1.5"><span className="h-px w-3 border-t border-dashed border-[#aeb4b5]" />34% target</span></div>
              </div>
              <div className="h-[245px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data} margin={{ top: 12, right: 4, left: -20, bottom: 0 }}>
                    <defs><linearGradient id="conversionFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff6b4a" stopOpacity={0.22} /><stop offset="100%" stopColor="#ff6b4a" stopOpacity={0.01} /></linearGradient></defs>
                    <CartesianGrid stroke="#eaebe7" vertical={false} />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} dy={8} />
                    <YAxis domain={[20, 45]} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="target" stroke="#a9b0b1" strokeWidth={1} strokeDasharray="5 5" fill="none" dot={false} />
                    <Area type="monotone" dataKey="rate" stroke="#f26849" strokeWidth={2.5} fill="url(#conversionFill)" activeDot={{ r: 5, fill: "#f26849", stroke: "#fff", strokeWidth: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-[#efefeb] pt-3 text-[10px] text-[#858c91]"><span>Based on {range === "6 months" ? "3,323" : "5,951"} trial starts</span><button className="flex items-center gap-1 font-bold text-[#314a5a] hover:text-[#f26849]">Explore this metric <ArrowRight className="size-3" /></button></div>
            </div>

            <div className="enter-up delay-2 rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)] sm:p-5">
              <div className="mb-5 flex items-start justify-between"><div><h2 className="text-sm font-bold">Conversion funnel</h2><p className="mt-1 text-[11px] text-[#858c91]">Current month · All sources</p></div><Button variant="ghost" size="icon" className="size-7"><MoreHorizontal className="size-4" /></Button></div>
              <div className="space-y-3.5">
                {funnelData.map((stage, index) => (
                  <div key={stage.name}>
                    <div className="mb-1.5 flex items-end justify-between"><span className="text-[11px] font-semibold text-[#536069]">{stage.name}</span><div className="text-right"><span className="text-xs font-bold">{stage.value.toLocaleString()}</span>{index > 0 && <span className="ml-1.5 text-[9px] text-[#9ba0a3]">{Math.round((stage.value / funnelData[index - 1].value) * 100)}%</span>}</div></div>
                    <div className="h-2.5 overflow-hidden rounded-sm bg-[#eff0ec]"><div className="h-full rounded-sm transition-all duration-700" style={{ width: stage.width, background: stage.color }} /></div>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-lg border border-[#efddd7] bg-[#fff7f4] p-3">
                <div className="flex gap-2"><Sparkles className="mt-0.5 size-3.5 shrink-0 text-[#e46346]" /><div><div className="text-[10px] font-bold text-[#a34733]">Northstar insight</div><p className="mt-1 text-[10px] leading-4 text-[#7c625b]">Activation to paid improved by 4.1pp after the onboarding update.</p></div></div>
              </div>
            </div>
          </section>

          <section className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(420px,1fr)]">
            <div className="rounded-xl border border-[#deded8] bg-white shadow-[0_1px_2px_rgba(20,32,44,.04)]">
              <div className="flex items-center justify-between border-b border-[#e9e9e5] px-4 py-4 sm:px-5"><div><h2 className="text-sm font-bold">Acquisition performance</h2><p className="mt-1 text-[11px] text-[#858c91]">Revenue contribution by first-touch channel</p></div><button className="text-[10px] font-bold text-[#3d5869]">View report</button></div>
              <div className="fine-scrollbar overflow-x-auto">
                <table className="w-full min-w-[610px] text-left">
                  <thead><tr className="border-b border-[#eeeeea] text-[9px] font-bold uppercase tracking-[.08em] text-[#959b9e]"><th className="px-5 py-3">Channel</th><th className="px-3 py-3">Leads</th><th className="px-3 py-3">Trials</th><th className="px-3 py-3">Trial → paid</th><th className="px-3 py-3">New MRR</th><th className="px-5 py-3 text-right">Trend</th></tr></thead>
                  <tbody>{channels.map((row, index) => <tr key={row.channel} className="border-b border-[#f0f0ec] last:border-0 hover:bg-[#fafaf7]"><td className="px-5 py-3.5"><div className="flex items-center gap-2.5"><span className={cn("size-2 rounded-full", ["bg-[#ff6b4a]", "bg-[#19364c]", "bg-[#e4a05d]", "bg-[#bac4c1]"][index])} /><span className="text-[11px] font-semibold">{row.channel}</span></div></td><td className="px-3 py-3.5 text-[11px] text-[#657078]">{row.leads}</td><td className="px-3 py-3.5 text-[11px] text-[#657078]">{row.trials}</td><td className="px-3 py-3.5 text-[11px] font-bold">{row.rate}</td><td className="px-3 py-3.5 text-[11px] font-bold">{row.mrr}</td><td className={cn("px-5 py-3.5 text-right text-[10px] font-bold", row.trend > 0 ? "text-[#278255]" : "text-[#cf593e]")}>{row.trend > 0 ? "+" : ""}{row.trend}%</td></tr>)}</tbody>
                </table>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[.8fr_1.2fr]">
              <div className="rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)]">
                <div><h2 className="text-sm font-bold">New MRR mix</h2><p className="mt-1 text-[11px] text-[#858c91]">$127.5k total</p></div>
                <div className="relative mx-auto h-[145px] max-w-[190px]">
                  <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={revenueData} dataKey="value" innerRadius={43} outerRadius={61} paddingAngle={3} stroke="none">{revenueData.map((item) => <Cell key={item.name} fill={item.fill} />)}</Pie></PieChart></ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="text-center"><div className="text-lg font-bold">$42.6k</div><div className="text-[8px] uppercase text-[#8d9498]">new MRR</div></div></div>
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">{revenueData.map((item) => <div key={item.name} className="flex items-center gap-1.5 text-[9px] text-[#6e777d]"><span className="size-1.5 rounded-full" style={{ background: item.fill }} />{item.name}<b className="ml-auto text-[#354550]">{item.value}%</b></div>)}</div>
              </div>

              <div className="rounded-xl border border-[#deded8] bg-white p-4 shadow-[0_1px_2px_rgba(20,32,44,.04)]">
                <div className="mb-4 flex items-start justify-between"><div><h2 className="text-sm font-bold">Connected sources</h2><p className="mt-1 text-[11px] text-[#858c91]">Streaming into warehouse</p></div><Link2 className="size-4 text-[#899196]" /></div>
                <div className="space-y-3">{sources.map((source) => <div key={source.name} className="flex items-center gap-2.5"><div className="grid size-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold text-white" style={{ background: source.color }}>{source.initial}</div><div className="min-w-0 flex-1"><div className="flex items-center gap-1.5"><span className="truncate text-[10px] font-bold">{source.name}</span><span className="size-1.5 rounded-full bg-[#3db477]" /></div><div className="truncate text-[8px] text-[#92989c]">{source.synced} · {source.records}</div></div><ChevronRight className="size-3.5 text-[#b2b6b7]" /></div>)}</div>
                <button className="mt-4 flex w-full items-center justify-center gap-1 border-t border-[#eeeeea] pt-3 text-[9px] font-bold text-[#435b69]"><Activity className="size-3" />View ingestion monitor</button>
              </div>
            </div>
          </section>

          <section className="mt-3 rounded-xl border border-[#deded8] bg-[#172b3c] p-4 text-white shadow-[0_6px_25px_rgba(22,43,60,.12)] sm:flex sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3"><div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#ff6b4a]"><Sparkles className="size-4" /></div><div><div className="text-[12px] font-bold">Ask your data anything</div><div className="mt-1 text-[10px] text-white/48">Build a metric in seconds, no spreadsheets or SQL required.</div></div></div>
            <div className="mt-3 flex gap-2 sm:mt-0"><div className="hidden items-center gap-2 rounded-lg bg-white/[.06] px-3 text-[10px] text-white/50 md:flex"><Search className="size-3" />“Compare churn by acquisition channel”</div><Button className="bg-white text-[#16293b] hover:bg-[#f3f3ef]">Open KPI Explorer<ArrowRight className="size-3.5" /></Button></div>
          </section>

          <footer className="flex items-center justify-between px-1 py-5 text-[9px] text-[#989da0]"><span>Northstar data warehouse · Updated continuously</span><div className="flex gap-4"><span className="flex items-center gap-1"><Clock3 className="size-3" />UTC−04:00</span><span className="flex items-center gap-1"><CircleHelp className="size-3" />Data guide</span></div></footer>
        </div>
      </main>
    </div>
  )
}

export default App
