import { CircleStop, Play } from "lucide-react";
import { useState } from "react";
import { useRuntimeData, type ReplayScenario } from "../lib/runtime-data";
import { Button } from "./ui/button";

const scenarios: Array<{ value: ReplayScenario; label: string }> = [
  { value: "growth", label: "Growth" },
  { value: "funnel-leak", label: "Funnel Leak" },
  { value: "churn-spike", label: "Churn Spike" },
  { value: "win-back", label: "Recovery / Win-back" },
];

export function DemoDataControls() {
  const { replay, startReplay, stopReplay } = useRuntimeData();
  const [scenario, setScenario] = useState<ReplayScenario>("growth");

  return (
    <div className="w-full border-t border-[#dcddd8]">
      <div className="relative mx-auto flex w-full max-w-[1320px] flex-col items-stretch gap-1 px-4 py-2 sm:items-center sm:gap-3 sm:px-6 lg:flex-row lg:justify-between xl:px-8">
        <div className="sm:text-center lg:text-left">
          <div className="hidden text-[11px] font-bold text-[#304652] sm:block">Scenario runner</div>
          <p className="text-[11px] leading-4 text-[#7a8287] sm:mt-0.5 sm:text-[10px]">
            Replay 14 weeks of customer activity in this browser session.
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
          <label htmlFor="scenario-select" className="shrink-0 text-[10px] font-bold uppercase tracking-[.1em] text-[#7a8287] sm:tracking-[.08em]">
            Scenario
          </label>
          <select
            id="scenario-select"
            className="h-9 min-w-0 flex-1 appearance-none rounded-lg border border-[#d8dad5] bg-white px-3 text-[11px] font-semibold text-[#304652] outline-none focus:border-[#008088] sm:w-56 sm:flex-none"
            value={scenario}
            disabled={replay.running}
            onChange={(event) => setScenario(event.target.value as ReplayScenario)}
          >
            {scenarios.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <Button
            size="sm"
            className="h-9 shrink-0 sm:min-w-36"
            onClick={replay.running ? stopReplay : () => startReplay(scenario)}
          >
            {replay.running ? <CircleStop className="size-3.5" /> : <Play className="size-3.5" />}
            {replay.running ? `Playing ${replay.progress}/${replay.total}` : "Play"}
          </Button>
        </div>
      </div>
    </div>
  );
}
