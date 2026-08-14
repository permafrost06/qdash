import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { CheckCircle2, CircleStop, LoaderCircle, Play, Radio } from "lucide-react";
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
  progress: number;
  total: number;
  deliveries: Delivery[];
};

export function WebhookLab({
  passcode,
  receivedEvents,
  onPasscodeInvalid,
}: {
  passcode: string;
  receivedEvents: Array<{
    _id: string;
    source: string;
    type: string;
    status: string;
    receivedAt: number;
  }>;
  onPasscodeInvalid: () => void;
}) {
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stopping, setStopping] = useState(false);
  const status = useQuery(
    api.mockWebhooks.status,
    { passcode },
  ) as Status | undefined;
  const replayGrowthScenario = useAction(api.mockWebhooks.replayGrowthScenario);
  const stopStream = useMutation(api.mockWebhooks.stopStream);

  const replay = async () => {
    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      const result = await replayGrowthScenario({ passcode });
      setFailed(result.failed > 0);
      setMessage(
        result.stopped
          ? `Play stopped after ${result.deliveries} of ${result.total} events.`
          : result.failed > 0
          ? `Replay finished with ${result.failed} failed ${result.failed === 1 ? "delivery" : "deliveries"}.`
          : `Play complete: ${result.deliveries} events across ${result.weeks} weeks. The dashboard is updated.`,
      );
    } catch (error) {
      const errorMessage = error instanceof Error
        ? error.message.replace(/^.*Uncaught Error: /, "")
        : "Replay failed";
      if (errorMessage.includes("Invalid control passcode")) onPasscodeInvalid();
      setFailed(true);
      setMessage(errorMessage);
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    setStopping(true);
    setFailed(false);
    try {
      await stopStream({ passcode });
      setMessage(`Play stopped after ${status?.progress ?? 0} of ${status?.total ?? 43} events.`);
    } catch (error) {
      const errorMessage = error instanceof Error
        ? error.message.replace(/^.*Uncaught Error: /, "")
        : "Could not stop play";
      if (errorMessage.includes("Invalid control passcode")) onPasscodeInvalid();
      setFailed(true);
      setMessage(errorMessage);
    } finally {
      setStopping(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f4f3ef]">
      <div className="min-h-screen w-full">
        <div className="sticky top-0 z-10 border-b border-[#dcdcd6] bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="size-4 text-[#008088]" />
              <h2 className="text-base font-bold">Scenario Replay</h2>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
          <section className="overflow-hidden rounded-2xl border border-[#d8ddd8] bg-[#102331] text-white shadow-[0_20px_60px_rgba(16,35,49,.12)]">
            <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#62d1cd]">Featured replay</div>
                <h1 className="mt-3 max-w-xl text-2xl font-bold tracking-[-.04em] sm:text-3xl">Fourteen weeks of growth, fully played out.</h1>
                <p className="mt-3 max-w-xl text-xs leading-5 text-white/60">Play fourteen weeks of cohort activity from first lead through activation, payment, and churn. The dashboard updates from the same webhook path used in production.</p>
                <div className="mt-5 flex flex-wrap gap-2 text-[10px] font-semibold text-white/70">
                  <span className="rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5">8 cohorts</span>
                  <span className="rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5">43 events</span>
                  <span className="rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5">2 sec cadence</span>
                  <span className="rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5">14 weeks</span>
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[.07] p-4 backdrop-blur">
                <Button className="h-11 w-full bg-[#20aaa8] text-white hover:bg-[#269b9a]" disabled={busy || status?.running} onClick={replay}>
                  {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Play className="size-4" />}
                  {busy || status?.running ? "Playing growth scenario..." : "Play growth scenario"}
                </Button>
                {status?.running && (
                  <Button variant="outline" className="mt-2 h-10 w-full border-white/15 bg-transparent text-white hover:bg-white/10" disabled={stopping} onClick={stop}>
                    {stopping ? <LoaderCircle className="size-4 animate-spin" /> : <CircleStop className="size-4" />}
                    {stopping ? "Stopping..." : "Stop play"}
                  </Button>
                )}
                {status?.running && <p className="mt-3 text-center text-[10px] font-medium text-white/55">Delivering {status.progress} of {status.total} events</p>}
                {message && (
                  <p className={cn("mt-3 flex items-start gap-2 text-[10px] font-medium leading-4", failed ? "text-[#ffb09d]" : "text-[#8ee0c0]")}>
                    {!failed && <CheckCircle2 className="mt-0.5 size-3 shrink-0" />}
                    {message}
                  </p>
                )}
              </div>
            </div>
          </section>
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
    </main>
  );
}
