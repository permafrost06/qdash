import { useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { WebhookLab } from "./components/webhook-lab";

export default function DemoDataPage() {
  const dashboard = useQuery(api.dashboard.get);
  const recentEvents = useQuery(api.dashboard.recentEvents, { limit: 20 }) ?? [];
  const seedDashboard = useMutation(api.dashboard.seed);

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

  return <WebhookLab receivedEvents={recentEvents} />;
}
