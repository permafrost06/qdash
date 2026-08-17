import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"
import { RuntimeDataProvider } from "./lib/runtime-data"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RuntimeDataProvider>
      <App />
    </RuntimeDataProvider>
  </StrictMode>,
)
