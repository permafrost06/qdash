import { useDeferredValue, useEffect, useState } from "react";
import { useQuery } from "convex/react";
import {
  Check,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Copy,
  CreditCard,
  Database,
  Search,
  UserRound,
  XCircle,
  Zap,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { cn } from "../lib/utils";

type Customer = {
  _id: Id<"customers">;
  externalId: string;
  unifiedId?: string;
  stripeId?: string;
  ghlId?: string;
  adminId?: string;
  name?: string;
  company?: string;
  plan?: string;
  email?: string;
  channelKey: string;
  state: "lead" | "trial" | "activated" | "paid" | "churned";
  mrr: number;
  updatedAt: number;
};

type Source = "stripe" | "ghl" | "admin";
type Stage = "lead" | "trial" | "activated" | "subscription" | "paid" | "churned";

const card = "rounded-xl border border-[#deded8] bg-white shadow-[0_1px_2px_rgba(20,32,44,.04)]";
const stages: Array<{ key: Stage; label: string }> = [
  { key: "lead", label: "Lead" },
  { key: "trial", label: "Trial" },
  { key: "activated", label: "Activated" },
  { key: "subscription", label: "Subscription" },
  { key: "paid", label: "Paid" },
  { key: "churned", label: "Cancelled" },
];
const stateIndex: Record<Customer["state"], number> = {
  lead: 0,
  trial: 1,
  activated: 2,
  paid: 4,
  churned: 5,
};
const sourceMeta: Record<Source, { name: string; shortName: string; color: string; background: string }> = {
  stripe: { name: "Stripe customer", shortName: "Stripe", color: "#635bff", background: "#f1f0ff" },
  ghl: { name: "GHL contact", shortName: "GHL", color: "#24965b", background: "#eaf7ef" },
  admin: { name: "Admin user", shortName: "Admin", color: "#00777e", background: "#e8f6f5" },
};
const eventMeta: Record<string, { title: string; stage: Stage; detail: string }> = {
  "contact.created": { title: "Lead captured", stage: "lead", detail: "Contact created in GoHighLevel" },
  "trial.started": { title: "Trial started", stage: "trial", detail: "Product trial provisioned" },
  "customer.activated": { title: "Account activated", stage: "activated", detail: "First-value action completed" },
  "customer.subscription.created": { title: "Subscription created", stage: "subscription", detail: "Billing subscription established" },
  "invoice.payment_succeeded": { title: "Payment succeeded", stage: "paid", detail: "Invoice paid successfully" },
  "customer.subscription.deleted": { title: "Subscription cancelled", stage: "churned", detail: "Recurring subscription ended" },
};
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function displayName(customer: Customer) {
  return customer.name ?? customer.email?.split("@")[0].replace(/[._-]/g, " ") ?? "Unnamed customer";
}

function initials(customer: Customer) {
  return displayName(customer).split(" ").slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

function CopyId({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };
  return (
    <button onClick={copy} aria-label={`Copy ${value}`} className="rounded p-1 text-[#8a9297] hover:bg-black/5 hover:text-[#40515b]">
      {copied ? <Check className="size-3.5 text-[#278255]" /> : <Copy className="size-3.5" />}
    </button>
  );
}

function StateBadge({ state }: { state: Customer["state"] }) {
  const active = state === "paid";
  const cancelled = state === "churned";
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.08em]",
      active ? "border-[#c9e5d5] bg-[#eaf6ef] text-[#277b52]" : cancelled ? "border-[#efd2ca] bg-[#fbefeb] text-[#b8513c]" : "border-[#cbe2e0] bg-[#eaf5f3] text-[#00747b]",
    )}>
      <span className="size-1.5 rounded-full bg-current" />
      {state === "churned" ? "Cancelled" : state}
    </span>
  );
}

export function CustomerInspector() {
  const customers = (useQuery(api.dashboard.customers, { limit: 100 }) ?? []) as Customer[];
  const [selectedId, setSelectedId] = useState<Id<"customers"> | null>(null);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());
  const detail = useQuery(api.dashboard.customerDetail, selectedId ? { customerId: selectedId } : "skip");

  useEffect(() => {
    if (!selectedId && customers[0]) setSelectedId(customers[0]._id);
  }, [customers, selectedId]);

  const filtered = customers.filter((customer) =>
    [customer.name, customer.company, customer.email, customer.unifiedId, customer.externalId]
      .some((value) => value?.toLowerCase().includes(deferredSearch)),
  );
  const selected = detail?.customer as Customer | undefined;
  const timeline = detail?.timeline ?? [];

  return (
    <>
      <div className="grid items-start gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className={cn(card, "overflow-hidden lg:sticky lg:top-[88px]")}>
          <div className="border-b border-[#e9e9e5] p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8b9499]" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, or ID" className="h-9 w-full rounded-lg border border-[#dcded9] bg-[#fafaf7] pl-9 pr-3 text-[11px] outline-none placeholder:text-[#a0a6a9] focus:border-[#78aaa9] focus:bg-white" />
            </label>
            <div className="mt-2 px-1 text-[9px] font-semibold text-[#81898e]">{customers.length} unified profiles</div>
          </div>
          <div className="fine-scrollbar max-h-[560px] overflow-y-auto p-2">
            {filtered.map((customer) => (
              <button key={customer._id} onClick={() => setSelectedId(customer._id)} className={cn("flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors", selectedId === customer._id ? "bg-[#eaf5f3]" : "hover:bg-[#f6f6f2]")}>
                <div className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-[10px] font-extrabold", selectedId === customer._id ? "bg-[#008088] text-white" : "bg-[#e8ebea] text-[#56656e]")}>{initials(customer)}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-bold text-[#203542]">{displayName(customer)}</div>
                  <div className="mt-0.5 truncate text-[9px] text-[#8a9297]">{customer.company ?? customer.email}</div>
                </div>
                <span className={cn("size-2 shrink-0 rounded-full", customer.state === "paid" ? "bg-[#39aa70]" : customer.state === "churned" ? "bg-[#d5634a]" : "bg-[#d8a04e]")} />
              </button>
            ))}
            {!filtered.length && <div className="p-8 text-center text-[11px] text-[#8a9297]">No matching customers</div>}
          </div>
        </aside>

        {!selected ? (
          <div className={cn(card, "grid min-h-[360px] place-items-center p-8 text-center")}>
            <div><UserRound className="mx-auto size-6 text-[#8a9499]" /><p className="mt-2 text-xs font-semibold">Select a customer to inspect.</p></div>
          </div>
        ) : (
          <div className="min-w-0 space-y-3">
            <section className={cn(card, "overflow-hidden")}>
              <div className="relative border-b border-[#e9e9e5] p-4 sm:p-5">
                <div className="absolute right-0 top-0 h-24 w-48 bg-[radial-gradient(circle_at_top_right,rgba(0,128,136,.10),transparent_68%)]" />
                <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex items-center gap-3.5">
                    <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#142737] text-sm font-extrabold text-white">{initials(selected)}</div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold tracking-[-.025em]">{displayName(selected)}</h2><StateBadge state={selected.state} /></div>
                      <p className="mt-0.5 text-[11px] text-[#7d868b]">{selected.company ?? "Independent account"} · {selected.email}</p>
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-[9px] font-bold uppercase tracking-[.1em] text-[#91989c]">Current MRR</div>
                    <div className="mt-1 text-xl font-bold tracking-[-.04em]">{money.format(selected.mrr)}</div>
                    <div className="mt-0.5 text-[9px] text-[#92999c]">{selected.plan ?? "No plan assigned"}</div>
                  </div>
                </div>
              </div>
              <div className="bg-[#fafaf7] px-4 py-3 sm:px-5">
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2"><span className="text-[9px] font-bold uppercase tracking-[.1em] text-[#818b90]">Unified customer ID</span><span className="rounded-full bg-[#dceceb] px-2 py-0.5 text-[8px] font-bold uppercase text-[#00747b]">Canonical</span></div>
                  <div className="flex items-center gap-1 font-mono text-[11px] font-semibold text-[#29404d]">{selected.unifiedId ?? `qd_${selected.externalId}`}<CopyId value={selected.unifiedId ?? `qd_${selected.externalId}`} /></div>
                </div>
              </div>
            </section>

            <section className={cn(card, "p-4 sm:p-5")}>
              <div className="grid gap-2 sm:grid-cols-3">
                {(["stripe", "ghl", "admin"] as Source[]).map((source) => {
                  const id = source === "stripe" ? selected.stripeId : source === "ghl" ? selected.ghlId : selected.adminId;
                  const meta = sourceMeta[source];
                  return <div key={source} className="rounded-lg border border-[#e5e5e0] p-3">
                    <div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="grid size-6 place-items-center rounded-md text-[9px] font-black" style={{ color: meta.color, background: meta.background }}>{source === "stripe" ? "S" : source === "ghl" ? "G" : "A"}</span><span className="text-[10px] font-bold">{meta.name}</span></div>{id ? <CheckCircle2 className="size-3.5 text-[#36a86f]" /> : <Clock3 className="size-3.5 text-[#a3aaad]" />}</div>
                    <div className={cn("mt-3 flex items-center justify-between gap-1 font-mono text-[9px]", id ? "text-[#4c5c65]" : "italic text-[#a0a6a9]")}><span className="truncate">{id ?? "Not linked"}</span>{id && <CopyId value={id} />}</div>
                  </div>;
                })}
              </div>
            </section>

            <section className={cn(card, "overflow-hidden")}>
              <div className="border-b border-[#e9e9e5] p-4 sm:p-5">
                <div className="flex items-center gap-2"><Zap className="size-4 text-[#008088]" /><h2 className="text-sm font-bold">Lifecycle</h2></div>
                <div className="fine-scrollbar mt-5 overflow-x-auto pb-1">
                  <div className="flex min-w-[580px] items-start">
                    {stages.map((stage, index) => {
                      const reached = index <= stateIndex[selected.state];
                      const current = index === stateIndex[selected.state];
                      return <div key={stage.key} className="relative flex flex-1 flex-col items-center text-center">
                        {index > 0 && <div className={cn("absolute right-1/2 top-[9px] h-[2px] w-full", reached ? "bg-[#55aaa6]" : "bg-[#e1e3df]")} />}
                        <div className={cn("relative z-10 grid size-5 place-items-center rounded-full border-2 bg-white", reached ? current ? "border-[#008088] shadow-[0_0_0_4px_rgba(0,128,136,.10)]" : "border-[#55aaa6]" : "border-[#dfe1dd]")}>{reached && !current && <Check className="size-2.5 text-[#16817f]" />}{current && <span className="size-1.5 rounded-full bg-[#008088]" />}</div>
                        <span className={cn("mt-2 text-[8px] font-bold uppercase tracking-[.06em]", reached ? "text-[#35505a]" : "text-[#a2a8aa]")}>{stage.label}</span>
                      </div>;
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between"><h3 className="text-[10px] font-bold uppercase tracking-[.1em] text-[#69757c]">Cross-platform timeline</h3><span className="text-[9px] text-[#92999d]">{timeline.length} events</span></div>
                {timeline.length ? <div>
                  {timeline.map((event, index) => {
                    const meta = eventMeta[event.type] ?? { title: event.type, stage: "lead" as Stage, detail: "Platform event processed" };
                    const source = sourceMeta[event.source as Source];
                    const Icon = meta.stage === "paid" ? CircleDollarSign : meta.stage === "churned" ? XCircle : meta.stage === "subscription" ? CreditCard : meta.stage === "activated" ? Zap : meta.stage === "trial" ? Database : UserRound;
                    return <div key={event._id} className="relative flex gap-3 pb-5 last:pb-0">
                      {index < timeline.length - 1 && <div className="absolute bottom-0 left-[15px] top-8 w-px bg-[#e1e3df]" />}
                      <div className="relative z-10 grid size-8 shrink-0 place-items-center rounded-lg border border-[#e0e2de] bg-white"><Icon className="size-3.5" style={{ color: source.color }} /></div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center"><div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold">{meta.title}</span><span className="rounded px-1.5 py-0.5 text-[8px] font-bold" style={{ color: source.color, background: source.background }}>{source.shortName}</span></div><time className="text-[9px] text-[#92999d]">{new Date(event.receivedAt).toLocaleString([], { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</time></div>
                        <p className="mt-1 text-[10px] text-[#7f888d]">{meta.detail}</p>
                        <code className="mt-1.5 block truncate text-[8px] text-[#a0a6a9]">{event.type}</code>
                      </div>
                    </div>;
                  })}
                </div> : <div className="rounded-lg border border-dashed border-[#dfe1dc] p-8 text-center"><Database className="mx-auto size-5 text-[#a1a8ab]" /><p className="mt-2 text-[11px] font-semibold">No lifecycle events matched this identity.</p><p className="mt-1 text-[9px] text-[#91989c]">New provider events will appear here automatically.</p></div>}
              </div>
            </section>
          </div>
        )}
      </div>
    </>
  );
}
