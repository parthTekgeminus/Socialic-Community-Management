import { MotionConfig } from "framer-motion";
import { BrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { Spinner } from "@/components/ui/spinner";
import { GetStartedPage } from "./pages/GetStartedPage";
import { router } from "./router";
import { useTenantStore } from "./stores/useTenantStore";

export function App() {
  const tenant = useTenantStore((s) => s.tenant);
  const loading = useTenantStore((s) => s.loading);

  if (!tenant && loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-ink-muted">
        <Spinner label="Loading community" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <main className="min-h-dvh overflow-x-clip bg-page">
            <GetStartedPage standalone />
          </main>
        </BrowserRouter>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
    </MotionConfig>
  );
}

export default App;
