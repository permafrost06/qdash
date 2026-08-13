import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { ConvexProvider, ConvexReactClient } from "convex/react"
import App from "./App"
import DemoDataPage from "./DemoDataPage"
import "./index.css"

const convexUrl = import.meta.env.VITE_CONVEX_URL
if (!convexUrl) throw new Error("VITE_CONVEX_URL is required. Run `pnpm convex dev` first.")
const convex = new ConvexReactClient(convexUrl)
const Root = window.location.pathname.replace(/\/$/, "") === "/demo-data" ? DemoDataPage : App

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <Root />
    </ConvexProvider>
  </StrictMode>,
)
