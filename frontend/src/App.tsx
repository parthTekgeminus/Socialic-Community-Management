import { RouterProvider } from "react-router/dom";
import { Button } from "./components/ui/Button";
import { Spinner } from "./components/ui/Spinner";
import { router } from "./router";
import { useTenantStore } from "./stores/useTenantStore";

export function App() {
  const tenant = useTenantStore((s) => s.tenant);
  const loading = useTenantStore((s) => s.loading);
  const error = useTenantStore((s) => s.error);
  const reload = useTenantStore((s) => s.bootstrap);

  if (!tenant && loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-ink-muted">
        <Spinner label="Loading community" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="max-w-md text-center">
          <h1 className="text-3xl text-ink">We can't open this community</h1>
          <p className="mt-3 text-ink-muted">
            {error ?? "The community did not load."} Check the address, or try
            again in a moment.
          </p>
          <div className="mt-6 flex justify-center">
            <Button onClick={() => void reload()}>Try again</Button>
          </div>
        </div>
      </div>
    );
  }

  return <RouterProvider router={router} />;
}

export default App;
