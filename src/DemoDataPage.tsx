import { useEffect, useState, type FormEvent } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { LoaderCircle, LockKeyhole } from "lucide-react";
import { api } from "../convex/_generated/api";
import { WebhookLab } from "./components/webhook-lab";
import { Button } from "./components/ui/button";

const passcodeStorageKey = "qdash.demoPasscode";

export default function DemoDataPage() {
  const [passcode, setPasscode] = useState(() => localStorage.getItem(passcodeStorageKey) ?? "");
  const [authenticatedPasscode, setAuthenticatedPasscode] = useState<string | null>(null);
  const [checkingPasscode, setCheckingPasscode] = useState(Boolean(passcode));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const dashboard = useQuery(api.dashboard.get);
  const recentEvents = useQuery(api.dashboard.recentEvents, { limit: 20 }) ?? [];
  const seedDashboard = useMutation(api.dashboard.seed);
  const validatePasscode = useAction(api.mockWebhooks.validatePasscode);

  useEffect(() => {
    if (dashboard === null) void seedDashboard();
  }, [dashboard, seedDashboard]);

  useEffect(() => {
    const savedPasscode = localStorage.getItem(passcodeStorageKey);
    if (!savedPasscode) {
      setCheckingPasscode(false);
      return;
    }

    let active = true;
    void validatePasscode({ passcode: savedPasscode })
      .then(() => {
        if (active) setAuthenticatedPasscode(savedPasscode);
      })
      .catch(() => {
        localStorage.removeItem(passcodeStorageKey);
        if (active) {
          setPasscode("");
          setError("Your saved passcode is no longer valid.");
        }
      })
      .finally(() => {
        if (active) setCheckingPasscode(false);
      });

    return () => {
      active = false;
    };
  }, [validatePasscode]);

  useEffect(() => {
    if (!authenticatedPasscode) return;
    const requireSavedPasscode = () => {
      if (localStorage.getItem(passcodeStorageKey) === authenticatedPasscode) return;
      setAuthenticatedPasscode(null);
      setPasscode("");
      setError("");
    };
    window.addEventListener("storage", requireSavedPasscode);
    document.addEventListener("visibilitychange", requireSavedPasscode);
    return () => {
      window.removeEventListener("storage", requireSavedPasscode);
      document.removeEventListener("visibilitychange", requireSavedPasscode);
    };
  }, [authenticatedPasscode]);

  const authenticate = async (event: FormEvent) => {
    event.preventDefault();
    if (!passcode) return setError("Enter the control passcode.");
    setSubmitting(true);
    setError("");
    try {
      await validatePasscode({ passcode });
      localStorage.setItem(passcodeStorageKey, passcode);
      setAuthenticatedPasscode(passcode);
    } catch (validationError) {
      setError(
        validationError instanceof Error
          ? validationError.message.replace(/^.*Uncaught Error: /, "")
          : "Could not verify the passcode.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const clearPasscode = () => {
    localStorage.removeItem(passcodeStorageKey);
    setAuthenticatedPasscode(null);
    setPasscode("");
    setError("Your saved passcode is no longer valid.");
  };

  if (checkingPasscode) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f2f5f3]">
        <div className="text-center">
          <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-2 border-[#d7d7d1] border-t-[#008088]" />
          <p className="text-xs font-semibold text-[#68737b]">
            Checking saved access...
          </p>
        </div>
      </div>
    );
  }

  if (!authenticatedPasscode) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f2f1ed] p-4">
        <section className="w-full max-w-sm rounded-2xl border border-[#d9dcd7] bg-white p-6 shadow-[0_24px_70px_rgba(20,39,55,.10)] sm:p-7">
          <div className="grid size-10 place-items-center rounded-xl bg-[#102331] text-white">
            <LockKeyhole className="size-4" />
          </div>
          <h1 className="mt-5 text-xl font-bold tracking-[-.035em] text-[#142737]">Enter the demo</h1>
          <p className="mt-1.5 text-[11px] leading-5 text-[#737d84]">Enter the control passcode once. It will stay saved on this device for future visits.</p>
          <form className="mt-5" onSubmit={authenticate}>
            <label htmlFor="demo-passcode" className="text-[9px] font-bold uppercase tracking-[.13em] text-[#717980]">Control passcode</label>
            <input
              id="demo-passcode"
              type="password"
              autoFocus
              autoComplete="current-password"
              className="mt-2 h-10 w-full rounded-lg border border-[#d9d9d3] bg-[#fafaf7] px-3 text-xs outline-none focus:border-[#008088] focus:bg-white"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              placeholder="Enter passcode"
            />
            {error && <p className="mt-2 text-[10px] font-medium leading-4 text-[#b4513b]">{error}</p>}
            <Button type="submit" className="mt-4 w-full" disabled={submitting}>
              {submitting && <LoaderCircle className="size-4 animate-spin" />}
              {submitting ? "Checking access..." : "Continue"}
            </Button>
          </form>
        </section>
      </main>
    );
  }

  if (!dashboard) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f2f5f3]">
        <div className="text-center">
          <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-2 border-[#d7d7d1] border-t-[#008088]" />
          <p className="text-xs font-semibold text-[#68737b]">Loading replay...</p>
        </div>
      </div>
    );
  }

  return <WebhookLab passcode={authenticatedPasscode} receivedEvents={recentEvents} onPasscodeInvalid={clearPasscode} />;
}
