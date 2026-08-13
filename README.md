# Q-Dash Growth Intelligence

Q-Dash is an event-driven growth intelligence dashboard for REsimpli, the all-in-one CRM for real estate investors. It connects acquisition, billing, and first-party product activity into one operational view.

## Development

1. Install dependencies with `pnpm install`.
2. Copy `.env.example` to `.env.local` or run `pnpm convex dev --once` to configure Convex.
3. Set the Convex editor secret with `pnpm convex env set DEMO_EDITOR_PASSCODE <passcode>`.
4. Set `CONVEX_WEBHOOK_URL` to the deployment's `.convex.site` URL and set the same local passcode in `MOCK_CONTROL_PASSCODE`.
5. Run `pnpm dev:all`, or run `pnpm dev` when Convex functions are already deployed.

Both Vite and the Fastify mock webhook server bind to `0.0.0.0`. Vite proxies `/mock-api` to Fastify, so the Webhook Lab works when the dashboard is opened from another device on the network.

## Demo Controls

- **Edit data** updates baseline monthly, channel, source, and configuration values in Convex.
- **Webhook Lab** emits individual events, lifecycle scenarios, or a scheduled stream from the separate Fastify process.
- The default development passcode in this workspace is `qdash-demo`. Change it before sharing a deployment.

Mock events are delivered over HTTP to `/webhooks/stripe`, `/webhooks/ghl`, and `/webhooks/admin`. Convex stores the raw event ledger, deduplicates provider event IDs, normalizes investor-account state, and updates dashboard aggregates reactively.

Webhook endpoints intentionally have no authentication in this demo and must not be treated as production-ready endpoints.
