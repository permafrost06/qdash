import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Activity, Database, Radio, SlidersHorizontal } from "lucide-react";
import { api } from "../convex/_generated/api";
import type { EditableDashboardData } from "../shared/dashboard";
import { DataEditor } from "./components/data-editor";
import { WebhookLab } from "./components/webhook-lab";
import { Button } from "./components/ui/button";

export default function DemoDataPage() {
  const [editorOpen, setEditorOpen] = useState(false);
  const [labOpen, setLabOpen] = useState(false);
  const dashboard = useQuery(api.dashboard.get);
  const recentEvents =
    useQuery(
      api.dashboard.recentEvents,
      labOpen ? { limit: 20 } : "skip",
    ) ?? [];
  const seedDashboard = useMutation(api.dashboard.seed);
  const saveDashboard = useMutation(api.dashboard.save);
  const resetDashboard = useMutation(api.dashboard.reset);

  useEffect(() => {
    if (dashboard === null) void seedDashboard();
  }, [dashboard, seedDashboard]);

  if (!dashboard) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f2f5f3]">
        <div className="text-center">
          <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-2 border-[#d7d7d1] border-t-[#008088]" />
          <p className="text-xs font-semibold text-[#68737b]">
            Loading demo controls…
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f2f5f3] p-4 sm:p-8">
      <DataEditor
        open={editorOpen}
        data={dashboard as EditableDashboardData}
        onClose={() => setEditorOpen(false)}
        onSave={async (data, passcode) => {
          await saveDashboard({ data, passcode });
        }}
        onReset={async (passcode) => {
          await resetDashboard({ passcode });
        }}
      />
      <WebhookLab
        open={labOpen}
        onClose={() => setLabOpen(false)}
        receivedEvents={recentEvents}
      />

      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-[#008088] text-white">
            <Database className="size-5" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-[-0.03em]">Q-Dash</div>
            <div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#758087]">
              Demo controls
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-[#142737]">
            Mock data workspace
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#737d84]">
            Maintain the baseline dataset or emit mock platform events. These
            controls are intentionally separate from the reporting dashboard.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-[#deded8] bg-white p-5 shadow-sm">
            <div className="mb-4 grid size-10 place-items-center rounded-lg bg-[#eaf7f6] text-[#008088]">
              <SlidersHorizontal className="size-5" />
            </div>
            <h2 className="text-base font-bold">Baseline data</h2>
            <p className="mt-1 min-h-10 text-xs leading-5 text-[#7c858b]">
              Edit monthly metrics, growth motions, data sources, targets, and
              account totals stored in Convex.
            </p>
            <Button className="mt-5 w-full" onClick={() => setEditorOpen(true)}>
              <SlidersHorizontal className="size-4" />
              Edit baseline data
            </Button>
          </section>

          <section className="rounded-xl border border-[#deded8] bg-white p-5 shadow-sm">
            <div className="mb-4 grid size-10 place-items-center rounded-lg bg-[#eef1f3] text-[#19364c]">
              <Radio className="size-5" />
            </div>
            <h2 className="text-base font-bold">Webhook simulator</h2>
            <p className="mt-1 min-h-10 text-xs leading-5 text-[#7c858b]">
              Emit GHL, REsimpli product, and Stripe lifecycle events or run a
              scheduled event stream.
            </p>
            <Button className="mt-5 w-full" onClick={() => setLabOpen(true)}>
              <Activity className="size-4" />
              Open Webhook Lab
            </Button>
          </section>
        </div>

        <div className="mt-5 rounded-xl border border-[#d8e5e3] bg-[#edf7f5] p-4 text-xs leading-5 text-[#476469]">
          This route is for demo administration only. Return to the dashboard by
          entering the root URL manually.
        </div>
      </div>
    </main>
  );
}
