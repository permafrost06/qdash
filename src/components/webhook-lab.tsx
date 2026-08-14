import { useEffect, useState, type FormEvent } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { CircleStop, LoaderCircle, LockKeyhole, Play, X } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { Button } from "./ui/button";

type Status = {
  running: boolean;
  progress: number;
  total: number;
  scenario: string;
};

type ReplayScenario = "growth" | "funnel-leak" | "churn-spike" | "win-back";

const scenarios: Array<{ value: ReplayScenario; label: string }> = [
  { value: "growth", label: "Growth" },
  { value: "funnel-leak", label: "Funnel Leak" },
  { value: "churn-spike", label: "Churn Spike" },
  { value: "win-back", label: "Recovery / Win-back" },
];

const isReplayScenario = (scenario: string): scenario is ReplayScenario =>
  scenarios.some((option) => option.value === scenario);

export function DemoDataControls({
  passcode,
  passcodeError,
  onAuthenticate,
  onPasscodeInvalid,
}: {
  passcode: string | null;
  passcodeError: string;
  onAuthenticate: (passcode: string) => Promise<boolean>;
  onPasscodeInvalid: () => void;
}) {
  const [passcodeOpen, setPasscodeOpen] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [pendingAction, setPendingAction] = useState<"play" | "stop">("play");
  const [scenario, setScenario] = useState<ReplayScenario>("growth");
  const [authenticating, setAuthenticating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stopping, setStopping] = useState(false);
  const status = useQuery(api.mockWebhooks.status, {}) as Status | undefined;
  const replayScenario = useAction(api.mockWebhooks.replayScenario);
  const stopStream = useMutation(api.mockWebhooks.stopStream);
  const scenarioLabel = scenarios.find((option) => option.value === scenario)?.label ?? "scenario";

  useEffect(() => {
    if (status?.running && isReplayScenario(status.scenario)) setScenario(status.scenario);
  }, [status?.running, status?.scenario]);

  const replay = async (controlPasscode: string) => {
    setBusy(true);
    try {
      await replayScenario({ passcode: controlPasscode, scenario });
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message.replace(/^.*Uncaught Error: /, "")
          : "Replay failed";
      if (errorMessage.includes("Invalid control passcode")) {
        onPasscodeInvalid();
        setPendingAction("play");
        setPasscodeOpen(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const play = () => {
    if (!passcode) {
      setPendingAction("play");
      setPasscodeOpen(true);
      return;
    }
    void replay(passcode);
  };

  const stop = async (controlPasscode: string) => {
    setStopping(true);
    try {
      await stopStream({ passcode: controlPasscode });
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message.replace(/^.*Uncaught Error: /, "")
          : "Could not stop replay";
      if (errorMessage.includes("Invalid control passcode")) {
        onPasscodeInvalid();
        setPendingAction("stop");
        setPasscodeOpen(true);
      }
    } finally {
      setStopping(false);
    }
  };

  const stopPlaying = () => {
    if (!passcode) {
      setPendingAction("stop");
      setPasscodeOpen(true);
      return;
    }
    void stop(passcode);
  };

  const authenticateAndPlay = async (event: FormEvent) => {
    event.preventDefault();
    if (!passcodeInput) return;
    setAuthenticating(true);
    const authenticated = await onAuthenticate(passcodeInput);
    setAuthenticating(false);
    if (!authenticated) return;
    const controlPasscode = passcodeInput;
    setPasscodeInput("");
    setPasscodeOpen(false);
    if (pendingAction === "stop") void stop(controlPasscode);
    else void replay(controlPasscode);
  };

  return (
    <div className="w-full border-t border-[#dcddd8]">
      <div className="relative mx-auto flex w-full max-w-[1320px] flex-col items-stretch gap-1 px-4 py-2 sm:items-center sm:gap-3 sm:px-6 lg:flex-row lg:justify-between xl:px-8">
        <div className="sm:text-center lg:text-left">
          <div className="hidden text-[11px] font-bold text-[#304652] sm:block">Scenario runner</div>
          <p className="text-[11px] leading-4 text-[#7a8287] sm:mt-0.5 sm:text-[10px]">
            Replay 14 weeks of customer activity and watch the dashboard update live.
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
          <label
            htmlFor="scenario-select"
            className="shrink-0 text-[10px] font-bold uppercase tracking-[.1em] text-[#7a8287] sm:tracking-[.08em]"
          >
            Scenario
          </label>
          <select
            id="scenario-select"
            className="h-9 min-w-0 flex-1 appearance-none rounded-lg border border-[#d8dad5] bg-white px-3 text-[11px] font-semibold text-[#304652] outline-none focus:border-[#008088] sm:w-56 sm:flex-none"
            value={scenario}
            disabled={busy || stopping || status?.running}
            onChange={(event) => setScenario(event.target.value as ReplayScenario)}
          >
            {scenarios.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>

          <Button
            size="sm"
            className="h-9 shrink-0 sm:min-w-36"
            disabled={stopping || (busy && !status?.running)}
            onClick={status?.running ? stopPlaying : play}
          >
            {stopping || (busy && !status?.running) ? (
              <LoaderCircle className="size-3.5 animate-spin" />
            ) : status?.running ? (
              <CircleStop className="size-3.5" />
            ) : (
              <Play className="size-3.5" />
            )}
            {stopping
              ? "Stopping..."
              : status?.running
                ? `Playing ${status.progress}/${status.total}`
                : busy
                  ? "Starting..."
                  : "Play"}
          </Button>
        </div>

        {passcodeOpen && (
          <form
            className="absolute right-4 top-[calc(100%+8px)] z-40 w-[min(320px,calc(100vw-32px))] rounded-xl border border-[#d8dad5] bg-white p-4 shadow-[0_18px_45px_rgba(16,35,49,.18)] sm:right-0"
            onSubmit={authenticateAndPlay}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#142737]">
                  <LockKeyhole className="size-3.5 text-[#008088]" />
                  Enter passcode to {pendingAction}
                </div>
                <p className="mt-1 text-[10px] text-[#7a8287]">
                  The {scenarioLabel} scenario will{" "}
                  {pendingAction === "stop" ? "stop" : "start"} after
                  verification.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close passcode prompt"
                className="grid size-7 shrink-0 place-items-center rounded-md text-[#7a8287] hover:bg-[#f1f2ee] hover:text-[#142737]"
                onClick={() => setPasscodeOpen(false)}
              >
                <X className="size-3.5" />
              </button>
            </div>
            <input
              type="password"
              autoFocus
              autoComplete="current-password"
              className="mt-3 h-9 w-full rounded-lg border border-[#d9d9d3] bg-[#fafaf7] px-3 text-xs outline-none focus:border-[#008088] focus:bg-white"
              value={passcodeInput}
              onChange={(event) => setPasscodeInput(event.target.value)}
              placeholder="Control passcode"
            />
            {passcodeError && (
              <p className="mt-1.5 text-[10px] font-medium text-[#b4513b]">
                {passcodeError}
              </p>
            )}
            <Button
              type="submit"
              size="sm"
              className="mt-3 w-full"
              disabled={authenticating || !passcodeInput}
            >
              {authenticating && (
                <LoaderCircle className="size-3.5 animate-spin" />
              )}
              {authenticating ? "Checking..." : `Verify and ${pendingAction}`}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
