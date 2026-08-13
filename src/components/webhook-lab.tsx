import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { Activity, CircleStop, Play, Radio, Send, X } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

type Delivery = {
  _id?: string;
  providerEventId: string;
  source: string;
  type: string;
  customerId: string;
  status: "delivered" | "failed";
  attempts: number;
  statusCode?: number;
  error?: string;
  createdAt: number;
};
type Status = {
  running: boolean;
  intervalMs: number;
  scenario: string;
  deliveries: Delivery[];
};

export function WebhookLab({
  open,
  onClose,
  receivedEvents,
}: {
  open: boolean;
  onClose: () => void;
  receivedEvents: Array<{
    _id: string;
    source: string;
    type: string;
    status: string;
    receivedAt: number;
  }>;
}) {
  const [passcode, setPasscode] = useState("");
  const [connectedPasscode, setConnectedPasscode] = useState("");
  const [scenario, setScenario] = useState("growth");
  const [intervalMs, setIntervalMs] = useState(5000);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const status = useQuery(
    api.mockWebhooks.status,
    open && connectedPasscode ? { passcode: connectedPasscode } : "skip",
  ) as Status | undefined;
  const emit = useAction(api.mockWebhooks.emit);
  const emitScenario = useAction(api.mockWebhooks.emitScenario);
  const validatePasscode = useAction(api.mockWebhooks.validatePasscode);
  const startStream = useMutation(api.mockWebhooks.startStream);
  const stopStream = useMutation(api.mockWebhooks.stopStream);

  const connect = async () => {
    if (!passcode) return setMessage("Enter the control passcode.");
    setBusy(true);
    setMessage("");
    try {
      await validatePasscode({ passcode });
      setConnectedPasscode(passcode);
      setMessage("Connected to Convex actions.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message.replace(/^.*Uncaught Error: /, "")
          : "Could not connect",
      );
    } finally {
      setBusy(false);
    }
  };
  if (!open) return null;

  const run = async (operation: () => Promise<unknown>) => {
    if (!connectedPasscode)
      return setMessage("Connect with the control passcode first.");
    setBusy(true);
    setMessage("");
    try {
      await operation();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message.replace(/^.*Uncaught Error: /, "")
          : "Request failed",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-[#0d1924]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Webhook Lab"
    >
      <div className="fine-scrollbar h-full w-full max-w-[680px] overflow-y-auto bg-[#f4f3ef] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#dcdcd6] bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="size-4 text-[#008088]" />
              <h2 className="text-base font-bold">Webhook Lab</h2>
            </div>
            <p className="mt-1 text-[11px] text-[#7c858b]">
              Simulate GHL, REsimpli product, and Stripe account lifecycle events.
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>
        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-[#deded8] bg-white p-4">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#717980]">
              Control passcode
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="password"
                className="h-9 flex-1 rounded-md border border-[#d9d9d3] px-3 text-xs outline-none focus:border-[#ff7658]"
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                placeholder="Enter passcode"
              />
              <Button variant="outline" disabled={busy} onClick={connect}>
                {connectedPasscode ? "Connected" : "Connect"}
              </Button>
            </div>
            {message && (
              <p className="mt-2 text-[11px] font-medium text-[#b4513b]">
                {message}
              </p>
            )}
          </div>
          <div className="rounded-xl border border-[#deded8] bg-white p-4">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Scheduled stream</h3>
                <p className="text-[10px] text-[#858c91]">
                  Runs durable scenarios for up to 15 minutes
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-1 text-[9px] font-bold",
                  status?.running
                    ? "bg-[#e9f6ef] text-[#278255]"
                    : "bg-[#eee] text-[#777]",
                )}
              >
                {status?.running ? "RUNNING" : "STOPPED"}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-[10px] font-semibold">
                Scenario
                <select
                  className="h-9 w-full rounded-md border border-[#d9d9d3] bg-white px-2 text-xs"
                  value={scenario}
                  onChange={(event) => setScenario(event.target.value)}
                >
                  <option value="growth">Growth</option>
                  <option value="lifecycle">Full lifecycle</option>
                  <option value="churn-risk">Churn risk</option>
                </select>
              </label>
              <label className="space-y-1 text-[10px] font-semibold">
                Frequency
                <select
                  className="h-9 w-full rounded-md border border-[#d9d9d3] bg-white px-2 text-xs"
                  value={intervalMs}
                  onChange={(event) =>
                    setIntervalMs(Number(event.target.value))
                  }
                >
                  <option value={3000}>Every 3 seconds</option>
                  <option value={5000}>Every 5 seconds</option>
                  <option value={10000}>Every 10 seconds</option>
                  <option value={30000}>Every 30 seconds</option>
                </select>
              </label>
            </div>
            <div className="mt-3 flex gap-2">
              <Button
                disabled={busy}
                onClick={() =>
                  run(() =>
                    startStream({
                      passcode: connectedPasscode,
                      scenario: scenario as "growth" | "lifecycle" | "churn-risk",
                      intervalMs,
                    }),
                  )
                }
              >
                <Play className="size-3.5" />
                Start stream
              </Button>
              <Button
                disabled={busy}
                variant="outline"
                onClick={() =>
                  run(() => stopStream({ passcode: connectedPasscode }))
                }
              >
                <CircleStop className="size-3.5" />
                Stop
              </Button>
              <Button
                disabled={busy}
                variant="outline"
                onClick={() =>
                  run(() =>
                    emitScenario({
                      passcode: connectedPasscode,
                      scenario: scenario as
                        | "growth"
                        | "lifecycle"
                        | "churn-risk",
                    }),
                  )
                }
              >
                <Activity className="size-3.5" />
                Run once
              </Button>
            </div>
          </div>
          <div className="rounded-xl border border-[#deded8] bg-white p-4">
            <h3 className="text-sm font-bold">Emit one event</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                ["lead", "GHL lead"],
                ["trial", "Trial created"],
                ["activation", "First value"],
                ["subscription", "Subscription"],
                ["payment", "Plan payment"],
                ["cancellation", "Account churn"],
              ].map(([kind, label]) => (
                <Button
                  key={kind}
                  disabled={busy}
                  variant="outline"
                  onClick={() =>
                    run(() =>
                      emit({
                        passcode: connectedPasscode,
                        kind: kind as
                          | "lead"
                          | "trial"
                          | "activation"
                          | "subscription"
                          | "payment"
                          | "cancellation",
                      }),
                    )
                  }
                >
                  <Send className="size-3" />
                  {label}
                </Button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#deded8] bg-white p-4">
              <h3 className="mb-3 text-sm font-bold">Mock deliveries</h3>
              <div className="space-y-2">
                {status?.deliveries.slice(0, 8).map((item) => (
                  <div
                    key={item._id ?? item.providerEventId}
                    className="flex items-center gap-2 border-b border-[#eeeeea] pb-2 text-[10px]"
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        item.status === "delivered"
                          ? "bg-[#36ad73]"
                          : "bg-[#d65e44]",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold">{item.type}</div>
                      <div className="text-[#91979a]">
                        {item.source} · {item.attempts} attempt
                        {item.attempts === 1 ? "" : "s"}
                      </div>
                    </div>
                    <span>{item.statusCode ?? "ERR"}</span>
                  </div>
                ))}
                {!status?.deliveries.length && (
                  <p className="text-[10px] text-[#91979a]">
                    No deliveries yet.
                  </p>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-[#deded8] bg-white p-4">
              <h3 className="mb-3 text-sm font-bold">Convex event ledger</h3>
              <div className="space-y-2">
                {receivedEvents.slice(0, 8).map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center gap-2 border-b border-[#eeeeea] pb-2 text-[10px]"
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        item.status === "processed"
                          ? "bg-[#36ad73]"
                          : "bg-[#d65e44]",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold">{item.type}</div>
                      <div className="text-[#91979a]">
                        {item.source} ·{" "}
                        {new Date(item.receivedAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <span className="capitalize">{item.status}</span>
                  </div>
                ))}
                {!receivedEvents.length && (
                  <p className="text-[10px] text-[#91979a]">
                    No received events yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
