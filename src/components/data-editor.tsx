import { useEffect, useState } from "react";
import { ChevronDown, RotateCcw, Save, X } from "lucide-react";
import type { EditableDashboardData } from "../../shared/dashboard";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

type Tab = "overview" | "months" | "channels" | "sources";

const inputClass =
  "h-8 w-full rounded-md border border-[#d9d9d3] bg-white px-2.5 text-xs outline-none focus:border-[#008088] focus:ring-2 focus:ring-[#008088]/10 sm:h-9";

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
  const [expandedRecord, setExpandedRecord] = useState<string | null>(null);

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
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#dcdcd6] bg-white/95 px-4 py-3 backdrop-blur sm:px-5 sm:py-4">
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
        <div className="grid grid-cols-4 gap-1 border-b border-[#deded8] bg-white px-2 py-2 sm:px-5">
          {(["overview", "months", "channels", "sources"] as Tab[]).map(
            (item) => (
              <button
                key={item}
                onClick={() => {
                  setTab(item);
                  setExpandedRecord(null);
                }}
                className={cn(
                  "min-w-0 rounded-md px-1.5 py-1.5 text-[11px] font-semibold capitalize sm:px-3 sm:text-xs",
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
        <div className="flex-1 p-3 sm:p-5">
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
            <div className="space-y-2 sm:space-y-3">
              {draft.months.map((month, index) => (
                <div
                  key={month.key}
                  className="overflow-hidden rounded-xl border border-[#deded8] bg-white"
                >
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-3 py-3 text-left sm:px-4"
                    onClick={() =>
                      setExpandedRecord((current) =>
                        current === `month-${index}` ? null : `month-${index}`,
                      )
                    }
                    aria-expanded={expandedRecord === `month-${index}`}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#eaf7f6] text-[10px] font-bold text-[#00727a]">
                      {month.label}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold">{month.key}</span>
                      <span className="mt-0.5 block text-[10px] text-[#858c91]">
                        {month.trials.toLocaleString()} trials · {month.paid.toLocaleString()} paid · ${month.mrr.toLocaleString()} MRR
                      </span>
                    </span>
                    <ChevronDown className={cn("size-4 shrink-0 text-[#8b9296] transition-transform", expandedRecord === `month-${index}` && "rotate-180")} />
                  </button>
                  {expandedRecord === `month-${index}` && <div className="grid grid-cols-2 gap-2 border-t border-[#eeeeea] bg-[#fafaf7] p-3 sm:grid-cols-3 sm:gap-3 sm:p-4">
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
                  </div>}
                </div>
              ))}
            </div>
          )}
          {tab === "channels" && (
            <div className="space-y-2 sm:space-y-3">
              {draft.channels.map((channel, index) => (
                <div
                  key={channel.key}
                  className="overflow-hidden rounded-xl border border-[#deded8] bg-white"
                >
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-3 py-3 text-left sm:px-4"
                    onClick={() => setExpandedRecord((current) => current === `channel-${index}` ? null : `channel-${index}`)}
                    aria-expanded={expandedRecord === `channel-${index}`}
                  >
                    <span className="size-3 shrink-0 rounded-full" style={{ background: channel.color }} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{channel.name}</span><span className="mt-0.5 block text-[10px] text-[#858c91]">{channel.trials.toLocaleString()} trials · {channel.paid.toLocaleString()} paid · ${channel.mrr.toLocaleString()} MRR</span></span>
                    <ChevronDown className={cn("size-4 shrink-0 text-[#8b9296] transition-transform", expandedRecord === `channel-${index}` && "rotate-180")} />
                  </button>
                  {expandedRecord === `channel-${index}` && <div className="border-t border-[#eeeeea] bg-[#fafaf7] p-3 sm:p-4"><label className="mb-2 block space-y-1 text-[10px] font-semibold sm:mb-3">
                    Growth motion name
                    <input
                      className={inputClass}
                      value={channel.name}
                      onChange={(event) =>
                        updateChannel(index, "name", event.target.value)
                      }
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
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
                  </div></div>}
                </div>
              ))}
            </div>
          )}
          {tab === "sources" && (
            <div className="space-y-2 sm:space-y-3">
              {draft.sources.map((source, index) => (
                <div
                  key={source.key}
                  className="overflow-hidden rounded-xl border border-[#deded8] bg-white"
                >
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-3 py-3 text-left sm:px-4"
                    onClick={() => setExpandedRecord((current) => current === `source-${index}` ? null : `source-${index}`)}
                    aria-expanded={expandedRecord === `source-${index}`}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg text-xs font-black text-white" style={{ background: source.color }}>{source.initial}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{source.name}</span><span className="mt-0.5 block truncate text-[10px] text-[#858c91]">{source.records.toLocaleString()} records · {source.detail}</span></span>
                    <ChevronDown className={cn("size-4 shrink-0 text-[#8b9296] transition-transform", expandedRecord === `source-${index}` && "rotate-180")} />
                  </button>
                  {expandedRecord === `source-${index}` && <div className="grid grid-cols-2 gap-2 border-t border-[#eeeeea] bg-[#fafaf7] p-3 sm:gap-3 sm:p-4"><label className="space-y-1 text-[10px] font-semibold">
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
                  <label className="col-span-2 space-y-1 text-[10px] font-semibold">
                    Description
                    <input
                      className={inputClass}
                      value={source.detail}
                      onChange={(event) =>
                        updateSource(index, "detail", event.target.value)
                      }
                    />
                  </label></div>}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="sticky bottom-0 z-10 border-t border-[#dcdcd6] bg-white/95 p-3 backdrop-blur sm:p-4">
          <div className="flex flex-col gap-2 sm:mb-3 sm:flex-row">
            <input
              type="password"
              className={cn(inputClass, "sm:max-w-[240px]")}
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              placeholder="Editor passcode"
            />
            <div className="flex flex-1 gap-2">
              <Button size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(() => onReset(passcode), "Defaults restored.")
                }
              >
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
              <Button size="sm"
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
