import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  defaultAccounts,
  defaultDashboardData,
  type EditableDashboardData,
} from "../../shared/dashboard";

export type Source = "stripe" | "ghl" | "admin";
export type ReplayScenario = "growth" | "funnel-leak" | "churn-spike" | "win-back";

export type Customer = {
  _id: string;
  _creationTime: number;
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

export type WebhookEvent = {
  _id: string;
  _creationTime: number;
  providerEventId: string;
  customerId: string;
  source: Source;
  type: string;
  payload: Record<string, unknown>;
  status: "processed" | "duplicate" | "rejected";
  receivedAt: number;
  processedAt?: number;
  error?: string;
};

export type ReplayStatus = {
  running: boolean;
  progress: number;
  total: number;
  scenario: ReplayScenario;
  startedAt?: number;
};

export type Delivery = {
  _id: string;
  _creationTime: number;
  providerEventId: string;
  source: Source;
  type: string;
  customerId: string;
  status: "delivered";
  attempts: number;
  statusCode: number;
  createdAt: number;
};

type RuntimeData = {
  dashboard: EditableDashboardData;
  customers: Customer[];
  events: WebhookEvent[];
  deliveries: Delivery[];
  replay: ReplayStatus;
  startReplay: (scenario: ReplayScenario) => void;
  stopReplay: () => void;
};

const RuntimeDataContext = createContext<RuntimeData | null>(null);
const cloneDashboard = () => structuredClone(defaultDashboardData);
const replayDeliveryGapMs = 2_000;

const seedEvents = (now: number): WebhookEvent[] => {
  const fixtures = [
    ["stripe", "invoice.payment_succeeded", "acct_atlanta_01", { stripeCustomerId: "cus_R5pATL8vLm", amount: 299, currency: "usd", normalizedState: "paid" }, 42_000],
    ["admin", "customer.activated", "acct_tampa_02", { activationEvent: "campaign.launched", normalizedState: "activated" }, 96_000],
    ["ghl", "opportunity.status_changed", "acct_dallas_03", { pipelineStage: "Trial booked", channelKey: "partners" }, 154_000],
    ["stripe", "customer.subscription.created", "acct_charlotte_05", { plan: "pro", mrr: 599 }, 238_000],
    ["admin", "trial.started", "acct_dallas_03", { plan: "trial", channelKey: "partners" }, 312_000],
    ["ghl", "contact.created", "acct_phoenix_04", { channelKey: "organic", attribution: "content" }, 421_000],
    ["stripe", "customer.subscription.created", "acct_atlanta_01", { stripeCustomerId: "cus_R5pATL8vLm", plan: "Pro", mrr: 299, normalizedState: "subscription" }, 4 * 86_400_000],
    ["admin", "customer.activated", "acct_atlanta_01", { adminId: "usr_10482", activationEvent: "seller_list_imported", normalizedState: "activated" }, 6 * 86_400_000],
    ["admin", "trial.started", "acct_atlanta_01", { adminId: "usr_10482", plan: "Pro trial", normalizedState: "trial" }, 8 * 86_400_000],
    ["ghl", "contact.created", "acct_atlanta_01", { ghlContactId: "ghl_c_8x2at91", attribution: "Google paid search", normalizedState: "lead" }, 11 * 86_400_000],
    ["stripe", "customer.subscription.deleted", "acct_columbus_06", { stripeCustomerId: "cus_R5pCMH9eVx", mrr: 149, cancellationReason: "Too expensive", normalizedState: "churned" }, 2 * 86_400_000],
    ["stripe", "invoice.payment_succeeded", "acct_columbus_06", { stripeCustomerId: "cus_R5pCMH9eVx", amount: 149, normalizedState: "paid" }, 32 * 86_400_000],
    ["admin", "trial.started", "acct_columbus_06", { adminId: "usr_10804", normalizedState: "trial" }, 40 * 86_400_000],
  ] as const;

  return fixtures.map<WebhookEvent>(([source, type, customerId, details, age], index) => {
    const receivedAt = now - age;
    return {
      _id: `event_seed_${index + 1}`,
      _creationTime: receivedAt,
      providerEventId: `evt_demo_${source}_${index + 1}`,
      customerId,
      source,
      type,
      payload: { customerId, ...details },
      status: "processed",
      receivedAt,
      processedAt: receivedAt + 180,
    };
  }).sort((a, b) => b.receivedAt - a.receivedAt);
};

type EventKind = "lead" | "trial" | "activation" | "subscription" | "payment" | "cancellation";
type EventContext = { customerId: string; channelKey: string; mrr: number; count: number; monthKey: string; weekKey: string };
type PlannedEvent = { kind: EventKind; context: EventContext; weekIndex: number };
type ReplayCohort = Omit<EventContext, "count" | "monthKey" | "weekKey"> & {
  startWeek: number;
  leads: number;
  trials: number;
  activated: number;
  paid: number;
};

const eventTypes: Record<EventKind, { source: Source; type: string }> = {
  lead: { source: "ghl", type: "contact.created" },
  trial: { source: "admin", type: "trial.started" },
  activation: { source: "admin", type: "customer.activated" },
  subscription: { source: "stripe", type: "customer.subscription.created" },
  payment: { source: "stripe", type: "invoice.payment_succeeded" },
  cancellation: { source: "stripe", type: "customer.subscription.deleted" },
};

const replayWeeks = [
  { key: "2026-W27", label: "Jun 29", monthKey: "2026-06" },
  { key: "2026-W28", label: "Jul 6", monthKey: "2026-07" },
  { key: "2026-W29", label: "Jul 13", monthKey: "2026-07" },
  { key: "2026-W30", label: "Jul 20", monthKey: "2026-07" },
  { key: "2026-W31", label: "Jul 27", monthKey: "2026-07" },
  { key: "2026-W32", label: "Aug 3", monthKey: "2026-08" },
  { key: "2026-W33", label: "Aug 10", monthKey: "2026-08" },
  { key: "2026-W34", label: "Aug 17", monthKey: "2026-08" },
  { key: "2026-W35", label: "Aug 24", monthKey: "2026-08" },
  { key: "2026-W36", label: "Aug 31", monthKey: "2026-08" },
  { key: "2026-W37", label: "Sep 7", monthKey: "2026-09" },
  { key: "2026-W38", label: "Sep 14", monthKey: "2026-09" },
  { key: "2026-W39", label: "Sep 21", monthKey: "2026-09" },
  { key: "2026-W40", label: "Sep 28", monthKey: "2026-09" },
] as const;

const replayDetails: Record<ReplayScenario, string> = {
  growth: "Fourteen weeks of cohort activity show healthy growth with realistic conversion and revenue variation.",
  "funnel-leak": "Trial volume is rising, but recent cohorts are failing to activate and convert into paid subscriptions.",
  "churn-spike": "A late cluster of cancellations is eroding active customers and recurring revenue despite a healthy acquisition funnel.",
  "win-back": "Targeted recovery activity is returning recently churned accounts to paid plans and restoring recurring revenue.",
};

function addEvent(plan: PlannedEvent[], cohort: ReplayCohort, kind: EventKind, weekIndex: number, count: number, mrr = cohort.mrr) {
  if (count <= 0) return;
  const week = replayWeeks[weekIndex];
  if (!week) throw new Error(`Scenario event falls outside the replay window: week ${weekIndex}`);
  plan.push({ kind, weekIndex, context: { customerId: cohort.customerId, channelKey: cohort.channelKey, mrr, count, monthKey: week.monthKey, weekKey: week.key } });
}

function addLifecycle(plan: PlannedEvent[], cohort: ReplayCohort) {
  addEvent(plan, cohort, "lead", cohort.startWeek, cohort.leads);
  addEvent(plan, cohort, "trial", cohort.startWeek, cohort.trials);
  addEvent(plan, cohort, "activation", cohort.startWeek + 1, cohort.activated);
  addEvent(plan, cohort, "subscription", cohort.startWeek + 3, cohort.paid);
  addEvent(plan, cohort, "payment", cohort.startWeek + 3, cohort.paid);
}

function buildReplayPlan(scenario: ReplayScenario) {
  const id = (index: number) => `cus_demo_${scenario}_${index + 1}`;
  let cohorts: ReplayCohort[];
  if (scenario === "funnel-leak") {
    cohorts = [
      { customerId: id(0), channelKey: "partners", mrr: 1196, startWeek: 0, leads: 20, trials: 10, activated: 7, paid: 4 },
      { customerId: id(1), channelKey: "sales-demo", mrr: 1196, startWeek: 1, leads: 24, trials: 12, activated: 8, paid: 4 },
      { customerId: id(2), channelKey: "self-serve", mrr: 897, startWeek: 2, leads: 28, trials: 14, activated: 8, paid: 3 },
      { customerId: id(3), channelKey: "organic", mrr: 598, startWeek: 3, leads: 34, trials: 18, activated: 8, paid: 2 },
      { customerId: id(4), channelKey: "self-serve", mrr: 598, startWeek: 5, leads: 40, trials: 22, activated: 7, paid: 2 },
      { customerId: id(5), channelKey: "organic", mrr: 299, startWeek: 7, leads: 46, trials: 26, activated: 6, paid: 1 },
      { customerId: id(6), channelKey: "self-serve", mrr: 299, startWeek: 9, leads: 52, trials: 30, activated: 5, paid: 1 },
      { customerId: id(7), channelKey: "organic", mrr: 0, startWeek: 12, leads: 58, trials: 34, activated: 4, paid: 0 },
    ];
  } else if (scenario === "churn-spike") {
    cohorts = [
      { customerId: id(0), channelKey: "self-serve", mrr: 1196, startWeek: 0, leads: 24, trials: 12, activated: 8, paid: 4 },
      { customerId: id(1), channelKey: "partners", mrr: 1196, startWeek: 1, leads: 28, trials: 14, activated: 9, paid: 4 },
      { customerId: id(2), channelKey: "sales-demo", mrr: 1495, startWeek: 2, leads: 30, trials: 15, activated: 10, paid: 5 },
      { customerId: id(3), channelKey: "partners", mrr: 2396, startWeek: 3, leads: 36, trials: 18, activated: 12, paid: 4 },
      { customerId: id(4), channelKey: "organic", mrr: 897, startWeek: 4, leads: 32, trials: 16, activated: 10, paid: 3 },
      { customerId: id(5), channelKey: "self-serve", mrr: 1196, startWeek: 5, leads: 38, trials: 19, activated: 12, paid: 4 },
    ];
  } else if (scenario === "win-back") {
    cohorts = [
      { customerId: id(0), channelKey: "self-serve", mrr: 897, startWeek: 0, leads: 18, trials: 8, activated: 6, paid: 3 },
      { customerId: id(1), channelKey: "partners", mrr: 1196, startWeek: 1, leads: 22, trials: 10, activated: 7, paid: 4 },
      { customerId: id(2), channelKey: "sales-demo", mrr: 1198, startWeek: 2, leads: 20, trials: 9, activated: 6, paid: 2 },
      { customerId: id(3), channelKey: "self-serve", mrr: 897, startWeek: 3, leads: 24, trials: 11, activated: 7, paid: 3 },
      { customerId: id(4), channelKey: "organic", mrr: 598, startWeek: 5, leads: 26, trials: 12, activated: 7, paid: 2 },
      { customerId: id(5), channelKey: "partners", mrr: 1495, startWeek: 7, leads: 30, trials: 14, activated: 9, paid: 5 },
    ];
  } else {
    cohorts = [
      { customerId: id(0), channelKey: "self-serve", mrr: 897, startWeek: 0, leads: 24, trials: 12, activated: 8, paid: 3 },
      { customerId: id(1), channelKey: "partners", mrr: 1196, startWeek: 1, leads: 28, trials: 14, activated: 9, paid: 4 },
      { customerId: id(2), channelKey: "self-serve", mrr: 897, startWeek: 2, leads: 26, trials: 13, activated: 8, paid: 3 },
      { customerId: id(3), channelKey: "partners", mrr: 1495, startWeek: 3, leads: 32, trials: 16, activated: 11, paid: 5 },
      { customerId: id(4), channelKey: "sales-demo", mrr: 1196, startWeek: 5, leads: 30, trials: 15, activated: 10, paid: 4 },
      { customerId: id(5), channelKey: "sales-demo", mrr: 1794, startWeek: 7, leads: 36, trials: 18, activated: 12, paid: 6 },
      { customerId: id(6), channelKey: "organic", mrr: 1495, startWeek: 9, leads: 34, trials: 17, activated: 11, paid: 5 },
      { customerId: id(7), channelKey: "partners", mrr: 2093, startWeek: 10, leads: 40, trials: 20, activated: 13, paid: 7 },
    ];
  }

  const plan: PlannedEvent[] = [];
  cohorts.forEach((cohort) => addLifecycle(plan, cohort));
  if (scenario === "growth") {
    addEvent(plan, cohorts[0], "cancellation", 4, 2, 598);
    addEvent(plan, cohorts[1], "cancellation", 6, 1, 299);
    addEvent(plan, cohorts[2], "cancellation", 8, 1, 299);
  } else if (scenario === "churn-spike") {
    addEvent(plan, cohorts[0], "cancellation", 9, 1, 299);
    addEvent(plan, cohorts[1], "cancellation", 10, 2, 598);
    addEvent(plan, cohorts[2], "cancellation", 11, 3, 897);
    addEvent(plan, cohorts[3], "cancellation", 12, 2, 1198);
    addEvent(plan, cohorts[4], "cancellation", 13, 3, 897);
  } else if (scenario === "win-back") {
    const recoveries = [
      { cohort: cohorts[0], churnWeek: 7, recoveryWeek: 10, count: 2, mrr: 598 },
      { cohort: cohorts[1], churnWeek: 8, recoveryWeek: 12, count: 2, mrr: 598 },
      { cohort: cohorts[2], churnWeek: 9, recoveryWeek: 13, count: 1, mrr: 599 },
    ];
    recoveries.forEach(({ cohort, churnWeek, recoveryWeek, count, mrr }) => {
      addEvent(plan, cohort, "cancellation", churnWeek, count, mrr);
      addEvent(plan, cohort, "subscription", recoveryWeek, count, mrr);
      addEvent(plan, cohort, "payment", recoveryWeek, count, mrr);
    });
  }
  return plan.sort((a, b) => a.weekIndex - b.weekIndex);
}

function emptyReplayDashboard(scenario: ReplayScenario, now: number): EditableDashboardData {
  return {
    config: {
      key: "primary",
      conversionTarget: 34,
      activeCustomers: 0,
      priorActiveCustomers: 0,
      churnTarget: 3,
      insight: replayDetails[scenario],
      pipelineHealth: 100,
      updatedAt: now,
    },
    months: [
      { key: "2026-06", label: "Jun", leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0 },
      { key: "2026-07", label: "Jul", leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0 },
      { key: "2026-08", label: "Aug", leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0 },
      { key: "2026-09", label: "Sep", leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0 },
    ],
    weeks: replayWeeks.map((week) => ({ ...week, leads: 0, trials: 0, activated: 0, paid: 0, mrr: 0, churned: 0, eventCount: 0 })),
    channels: defaultDashboardData.channels.map((channel) => ({ ...channel, leads: 0, trials: 0, paid: 0, mrr: 0, priorMrr: 0 })),
    sources: defaultDashboardData.sources.map((source) => ({ ...source, records: 0, lastEventAt: now })),
  };
}

type ReplaySnapshot = {
  dashboard: EditableDashboardData;
  customers: Customer[];
  event: WebhookEvent;
  delivery: Delivery;
};

function applyPlannedEvent(
  dashboardValue: EditableDashboardData,
  customerValues: Customer[],
  item: PlannedEvent,
  index: number,
  startedAt: number,
): ReplaySnapshot {
  const dashboard = structuredClone(dashboardValue);
  const customers = structuredClone(customerValues);
  const { source, type } = eventTypes[item.kind];
  const receivedAt = startedAt + index * replayDeliveryGapMs;
  const eventId = `event_${startedAt}_${index + 1}`;
  const payload = {
    ...item.context,
    email: `${item.context.customerId}@qdash-demo.test`,
    amount: item.context.mrr,
    plan: item.context.mrr >= 599 ? "Enterprise" : item.context.mrr >= 299 ? "Pro" : "Basic",
    activationSignal: item.kind === "activation" ? "seller_list_imported" : undefined,
    opportunityStatus: item.kind === "lead" ? "open" : undefined,
  };
  const event: WebhookEvent = {
    _id: eventId,
    _creationTime: receivedAt,
    providerEventId: `evt_${source}_${startedAt}_${index + 1}`,
    customerId: item.context.customerId,
    source,
    type,
    payload,
    status: "processed",
    receivedAt,
    processedAt: receivedAt + 12,
  };
  const delivery: Delivery = {
    _id: `delivery_${eventId}`,
    _creationTime: receivedAt,
    providerEventId: event.providerEventId,
    source,
    type,
    customerId: item.context.customerId,
    status: "delivered",
    attempts: 1,
    statusCode: 200,
    createdAt: receivedAt,
  };
  const month = dashboard.months.find((row) => row.key === item.context.monthKey)!;
  const week = dashboard.weeks.find((row) => row.key === item.context.weekKey)!;
  const channel = dashboard.channels.find((row) => row.key === item.context.channelKey)!;
  const customerIndex = customers.findIndex((customer) => customer.externalId === item.context.customerId);
  const customer = customers[customerIndex];
  const count = item.context.count;

  week.eventCount += 1;
  const setCustomer = (state: Customer["state"], mrr = customer?.mrr ?? 0) => {
    const mappedId = source === "stripe" ? { stripeId: item.context.customerId } : source === "ghl" ? { ghlId: item.context.customerId } : { adminId: item.context.customerId };
    const nextCustomer: Customer = {
      ...customer,
      _id: customer?._id ?? `customer_${item.context.customerId}`,
      _creationTime: customer?._creationTime ?? receivedAt,
      externalId: customer?.externalId ?? item.context.customerId,
      unifiedId: customer?.unifiedId ?? `qd_${item.context.customerId}`,
      ...mappedId,
      email: payload.email,
      channelKey: item.context.channelKey,
      state,
      mrr,
      updatedAt: receivedAt,
    };
    if (customerIndex >= 0) customers[customerIndex] = nextCustomer;
    else customers.push(nextCustomer);
  };

  if (item.kind === "lead") {
    month.leads += count;
    week.leads += count;
    channel.leads += count;
    setCustomer("lead");
  } else if (item.kind === "trial") {
    if (customer?.state !== "trial") {
      month.trials += count;
      week.trials += count;
      channel.trials += count;
    }
    setCustomer("trial");
  } else if (item.kind === "activation") {
    if (customer?.state !== "activated") {
      month.activated += count;
      week.activated += count;
    }
    setCustomer(customer?.state === "paid" || customer?.state === "churned" ? customer.state : "activated");
  } else if (item.kind === "subscription") {
    setCustomer(customer?.state ?? "activated", item.context.mrr);
  } else if (item.kind === "payment") {
    if (customer?.state !== "paid") {
      month.paid += count;
      month.mrr += item.context.mrr;
      week.paid += count;
      dashboard.weeks.filter((row) => row.key >= item.context.weekKey).forEach((row) => { row.mrr += item.context.mrr; });
      channel.paid += count;
      channel.mrr += item.context.mrr;
      dashboard.config.activeCustomers += count;
    }
    setCustomer("paid", item.context.mrr);
  } else {
    if (customer?.state !== "churned") {
      month.churned += count;
      month.mrr = Math.max(0, month.mrr - item.context.mrr);
      week.churned += count;
      dashboard.weeks.filter((row) => row.key >= item.context.weekKey).forEach((row) => { row.mrr = Math.max(0, row.mrr - item.context.mrr); });
      channel.mrr = Math.max(0, channel.mrr - item.context.mrr);
      dashboard.config.activeCustomers = Math.max(0, dashboard.config.activeCustomers - count);
    }
    setCustomer("churned", 0);
  }

  dashboard.config.updatedAt = receivedAt;
  dashboard.sources = dashboard.sources.map((dataSource) => dataSource.key === source
    ? { ...dataSource, records: dataSource.records + 1, lastEventAt: receivedAt }
    : dataSource);
  return { dashboard, customers, event, delivery };
}

function buildReplaySnapshots(scenario: ReplayScenario, startedAt: number) {
  const plan = buildReplayPlan(scenario);
  let dashboard = emptyReplayDashboard(scenario, startedAt);
  let customers: Customer[] = [];
  const snapshots = plan.map((item, index) => {
    const snapshot = applyPlannedEvent(dashboard, customers, item, index, startedAt);
    dashboard = snapshot.dashboard;
    customers = snapshot.customers;
    return snapshot;
  });
  return { initialDashboard: emptyReplayDashboard(scenario, startedAt), plan, snapshots };
}

export function RuntimeDataProvider({ children }: { children: ReactNode }) {
  const createdAt = useRef(Date.now()).current;
  const timer = useRef<number | null>(null);
  const [dashboard, setDashboard] = useState(cloneDashboard);
  const [customers, setCustomers] = useState<Customer[]>(() =>
    defaultAccounts.map((account, index) => ({
      ...account,
      _id: `customer_${index + 1}`,
      _creationTime: createdAt - index * 3_600_000,
      updatedAt: createdAt - index * 3_600_000,
    })),
  );
  const [events, setEvents] = useState<WebhookEvent[]>(() => seedEvents(createdAt));
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [replay, setReplay] = useState<ReplayStatus>({ running: false, progress: 0, total: 14, scenario: "growth" });

  const stopReplay = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    setReplay((current) => ({ ...current, running: false }));
  };

  const startReplay = (scenario: ReplayScenario) => {
    stopReplay();
    const startedAt = Date.now();
    const { initialDashboard, plan, snapshots } = buildReplaySnapshots(scenario, startedAt);
    let index = 0;
    setEvents([]);
    setDeliveries([]);
    setCustomers([]);
    setDashboard(initialDashboard);
    setReplay({ running: true, progress: 0, total: plan.length, scenario, startedAt });

    timer.current = window.setInterval(() => {
      const snapshot = snapshots[index];
      if (!snapshot) {
        stopReplay();
        return;
      }
      const progress = index + 1;
      setEvents((current) => [snapshot.event, ...current]);
      setDeliveries((current) => [snapshot.delivery, ...current]);
      setCustomers(snapshot.customers);
      setDashboard(snapshot.dashboard);
      setReplay((current) => ({ ...current, progress }));
      index = progress;
      if (index === snapshots.length) stopReplay();
    }, replayDeliveryGapMs);
  };

  useEffect(() => () => {
    if (timer.current !== null) window.clearInterval(timer.current);
  }, []);

  return (
    <RuntimeDataContext.Provider value={{ dashboard, customers, events, deliveries, replay, startReplay, stopReplay }}>
      {children}
    </RuntimeDataContext.Provider>
  );
}

export function useRuntimeData() {
  const value = useContext(RuntimeDataContext);
  if (!value) throw new Error("useRuntimeData must be used inside RuntimeDataProvider");
  return value;
}

export type TableName =
  | "weeklyMetrics"
  | "monthlyMetrics"
  | "channelMetrics"
  | "customers"
  | "webhookEvents"
  | "webhookEventPayloads"
  | "mockDeliveries"
  | "mockStream";

export function deriveTableRows(data: Omit<RuntimeData, "startReplay" | "stopReplay">, table: TableName) {
  const document = (id: string, value: Record<string, unknown>, creationTime = createdTime(value)) => ({ _id: id, _creationTime: creationTime, ...value });
  switch (table) {
    case "weeklyMetrics":
      return [...data.dashboard.weeks].reverse().map((row) => document(`week_${row.key}`, row));
    case "monthlyMetrics":
      return [...data.dashboard.months].reverse().map((row) => document(`month_${row.key}`, row));
    case "channelMetrics":
      return data.dashboard.channels.map((row) => document(`channel_${row.key}`, row));
    case "customers":
      return data.customers;
    case "webhookEvents":
      return data.events.map(({ payload: _payload, ...event }) => event);
    case "webhookEventPayloads":
      return data.events.map((event) => document(`payload_${event._id}`, { eventId: event._id, payload: event.payload }, event._creationTime));
    case "mockDeliveries":
      return data.deliveries;
    case "mockStream":
      return data.replay.startedAt ? [document("stream_primary", {
        key: "primary",
        running: data.replay.running,
        scenario: data.replay.scenario,
        intervalMs: replayDeliveryGapMs,
        generation: data.replay.startedAt,
        progress: data.replay.progress,
        total: data.replay.total,
        lastRunAt: data.dashboard.config.updatedAt,
      }, data.replay.startedAt)] : [];
  }
}

function createdTime(value: Record<string, unknown>) {
  const timestamp = value.updatedAt ?? value.receivedAt ?? value.createdAt;
  return typeof timestamp === "number" ? timestamp : 0;
}
