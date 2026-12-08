import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { useAuthStore } from "./stores/useAuthStore.ts";
import { useTenantStore } from "./stores/useTenantStore.ts";

void useTenantStore.getState().bootstrap();
void useAuthStore.getState().restoreSession();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);