import { useEffect, useState } from "react";
import { RotateCcw, Save, X } from "lucide-react";
import type { EditableDashboardData } from "../../shared/dashboard";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

type Tab = "overview" | "months" | "channels" | "sources";

const inputClass =
  "h-9 w-full rounded-md border border-[#d9d9d3] bg-white px-2.5 text-xs outline-none focus:border-[#ff7658] focus:ring-2 focus:ring-[#ff7658]/10";

function NumberInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      className={inputClass}
      type="number"
      min="0"
      step="any"
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}

export function DataEditor({
  open,
  data,
  onClose,
  onSave,
  onReset,
}: {
  open: boolean;
  data: EditableDashboardData;
  onClose: () => void;
  onSave: (data: EditableDashboardData, passcode: string) => Promise<void>;
  onReset: (passcode: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(data);
  const [passcode, setPasscode] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setDraft(structuredClone(data)), [data, open]);
  if (!open) return null;

  const updateConfig = (
    key: keyof EditableDashboardData["config"],
    value: string | number,
  ) =>
    setDraft((current) => ({
      ...current,
      config: { ...current.config, [key]: value },
    }));
  const updateMonth = (
    index: number,
    key: keyof EditableDashboardData["months"][number],
    value: string | number,
  ) =>
    setDraft((current) => ({
      ...current,
      months: current.months.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  const updateChannel = (
    index: number,
    key: keyof EditableDashboardData["channels"][number],
    value: string | number,
  ) =>
    setDraft((current) => ({
      ...current,
      channels: current.channels.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  const updateSource = (
    index: number,
    key: keyof EditableDashboardData["sources"][number],
    value: string | number,
  ) =>
    setDraft((current) => ({
      ...current,
      sources: current.sources.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));

  const run = async (action: () => Promise<void>, success: string) => {
    if (!passcode) return setStatus("Enter the editor passcode.");
    setBusy(true);
    setStatus("");
    try {
      await action();
      setStatus(success);
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message.replace(/^.*Uncaught Error: /, "")
          : "Update failed",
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
      aria-label="Edit demo data"
    >
      <div className="fine-scrollbar flex h-full w-full max-w-[760px] flex-col overflow-y-auto bg-[#f4f3ef] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#dcdcd6] bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <h2 className="text-base font-bold">Edit demo data</h2>
            <p className="mt-0.5 text-[11px] text-[#7c858b]">
              REsimpli baseline metrics are stored in Convex. Webhooks add live
              account deltas.
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>
        <div className="flex gap-1 overflow-x-auto border-b border-[#deded8] bg-white px-5 py-2">
          {(["overview", "months", "channels", "sources"] as Tab[]).map(
            (item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold capitalize",
                  tab === item
                    ? "bg-[#172b3c] text-white"
                    : "text-[#667179] hover:bg-[#f1f1ed]",
                )}
              >
                {item}
              </button>
            ),
          )}
        </div>
        <div className="flex-1 p-5">
          {tab === "overview" && (
            <div className="grid gap-4 rounded-xl border border-[#deded8] bg-white p-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-[11px] font-semibold">
                Conversion target (%)
                <NumberInput
                  value={draft.config.conversionTarget}
                  onChange={(value) => updateConfig("conversionTarget", value)}
                />
              </label>
              <label className="space-y-1.5 text-[11px] font-semibold">
                Churn target (%)
                <NumberInput
                  value={draft.config.churnTarget}
                  onChange={(value) => updateConfig("churnTarget", value)}
                />
              </label>
              <label className="space-y-1.5 text-[11px] font-semibold">
                Active investor accounts
                <NumberInput
                  value={draft.config.activeCustomers}
                  onChange={(value) => updateConfig("activeCustomers", value)}
                />
              </label>
              <label className="space-y-1.5 text-[11px] font-semibold">
                Prior active accounts
                <NumberInput
                  value={draft.config.priorActiveCustomers}
                  onChange={(value) =>
                    updateConfig("priorActiveCustomers", value)
                  }
                />
              </label>
              <label className="space-y-1.5 text-[11px] font-semibold sm:col-span-2">
                Pipeline health (%)
                <NumberInput
                  value={draft.config.pipelineHealth}
                  onChange={(value) => updateConfig("pipelineHealth", value)}
                />
              </label>
              <label className="space-y-1.5 text-[11px] font-semibold sm:col-span-2">
                Insight
                <textarea
                  className={cn(inputClass, "h-20 py-2")}
                  value={draft.config.insight}
                  onChange={(event) =>
                    updateConfig("insight", event.target.value)
                  }
                />
              </label>
            </div>
          )}
          {tab === "months" && (
            <div className="space-y-3">
              {draft.months.map((month, index) => (
                <div
                  key={month.key}
                  className="rounded-xl border border-[#deded8] bg-white p-4"
                >
                  <div className="mb-3 text-xs font-bold">
                    {month.label} · {month.key}
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {(
                      [
                        "leads",
                        "trials",
                        "activated",
                        "paid",
                        "mrr",
                        "churned",
                      ] as const
                    ).map((key) => (
                      <label
                        key={key}
                        className="space-y-1 text-[10px] font-semibold capitalize"
                      >
                        {key === "mrr" ? "MRR ($)" : key}
                        <NumberInput
                          value={month[key]}
                          onChange={(value) => updateMonth(index, key, value)}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {tab === "channels" && (
            <div className="space-y-3">
              {draft.channels.map((channel, index) => (
                <div
                  key={channel.key}
                  className="rounded-xl border border-[#deded8] bg-white p-4"
                >
                  <label className="mb-3 block space-y-1 text-[10px] font-semibold">
                    Growth motion name
                    <input
                      className={inputClass}
                      value={channel.name}
                      onChange={(event) =>
                        updateChannel(index, "name", event.target.value)
                      }
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {(
                      ["leads", "trials", "paid", "mrr", "priorMrr"] as const
                    ).map((key) => (
                      <label
                        key={key}
                        className="space-y-1 text-[10px] font-semibold capitalize"
                      >
                        {key === "priorMrr" ? "Prior MRR" : key}
                        <NumberInput
                          value={channel[key]}
                          onChange={(value) => updateChannel(index, key, value)}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {tab === "sources" && (
            <div className="space-y-3">
              {draft.sources.map((source, index) => (
                <div
                  key={source.key}
                  className="grid gap-3 rounded-xl border border-[#deded8] bg-white p-4 sm:grid-cols-2"
                >
                  <label className="space-y-1 text-[10px] font-semibold">
                    Source name
                    <input
                      className={inputClass}
                      value={source.name}
                      onChange={(event) =>
                        updateSource(index, "name", event.target.value)
                      }
                    />
                  </label>
                  <label className="space-y-1 text-[10px] font-semibold">
                    Records
                    <NumberInput
                      value={source.records}
                      onChange={(value) =>
                        updateSource(index, "records", value)
                      }
                    />
                  </label>
                  <label className="space-y-1 text-[10px] font-semibold sm:col-span-2">
                    Description
                    <input
                      className={inputClass}
                      value={source.detail}
                      onChange={(event) =>
                        updateSource(index, "detail", event.target.value)
                      }
                    />
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="sticky bottom-0 border-t border-[#dcdcd6] bg-white p-4">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="password"
              className={cn(inputClass, "sm:max-w-[240px]")}
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              placeholder="Editor passcode"
            />
            <div className="flex flex-1 gap-2">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(() => onReset(passcode), "Defaults restored.")
                }
              >
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
              <Button
                className="ml-auto"
                disabled={busy}
                onClick={() =>
                  run(() => onSave(draft, passcode), "Changes saved.")
                }
              >
                <Save className="size-3.5" />
                {busy ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
          {status && (
            <p className="text-[11px] font-medium text-[#9a4a37]">{status}</p>
          )}
        </div>
      </div>
    </div>
  );
}
