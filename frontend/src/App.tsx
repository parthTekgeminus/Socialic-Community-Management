import { useCallback, useEffect, useRef, useState } from "react";
import { fetchBackendHealth } from "./services/healthApi";
import type { HealthResponse } from "./types/health";

type HealthOutcome =
  | { status: "success"; data: HealthResponse }
  | { status: "aborted" }
  | { status: "error"; message: string };

async function runHealthRequest(signal: AbortSignal): Promise<HealthOutcome> {
  try {
    const data = await fetchBackendHealth(signal);
    return { status: "success", data };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { status: "aborted" };
    }
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Failed to reach backend",
    };
  }
}

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const manualAbortRef = useRef<AbortController | null>(null);

  const applyOutcome = useCallback(
    (outcome: HealthOutcome, signal: AbortSignal) => {
      if (outcome.status === "aborted" || signal.aborted) {
        return;
      }
      if (outcome.status === "success") {
        setHealth(outcome.data);
      } else {
        setHealth(null);
        setError(outcome.message);
      }
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void runHealthRequest(controller.signal)
      .then((outcome) => {
        applyOutcome(outcome, controller.signal);
      });

    return () => {
      controller.abort();
      manualAbortRef.current?.abort();
    };
  }, [applyOutcome]);

  const handleRefresh = () => {
    manualAbortRef.current?.abort();
    const controller = new AbortController();
    manualAbortRef.current = controller;
    setLoading(true);
    setError(null);
    
    void runHealthRequest(controller.signal)
      .then((outcome) => {
        applyOutcome(outcome, controller.signal);
      });
  };

  const isHealthy = health?.status === "ok" && health.database.connected;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <header className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Socialic Local Starter
            </h1>
            <p className="text-sm text-slate-500">
              Week 1 — Frontend to Backend Health Check
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="rounded-lg bg-blue-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            Refresh
          </button>
        </header>

        <div className="mt-5 space-y-4">
          {loading && (
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <progress
                aria-label="Checking backend health"
                className="h-2 w-24"
              />
              <span>Checking /api/health...</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              <strong>Backend Unreachable:</strong> {error}
            </div>
          )}

          {health && (
            <div
              aria-live="polite"
              className={`rounded-xl border p-4 text-sm ${
                isHealthy
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <p className="font-semibold">
                {isHealthy
                  ? "Connected to Socialic Backend & MongoDB Atlas"
                  : "Backend Running (Database Degraded)"}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-slate-600">Service</dt>
                <dd className="font-mono">{health.service}</dd>
                <dt className="text-slate-600">Environment</dt>
                <dd className="font-mono">{health.environment}</dd>
                <dt className="text-slate-600">Database</dt>
                <dd className="font-mono">{health.database.name}</dd>
                <dt className="text-slate-600">Registered Models</dt>
                <dd className="font-mono">
                  {health.database.registeredModels}
                </dd>
                <dt className="text-slate-600">Status / Uptime</dt>
                <dd className="font-mono">
                  {health.status} ({health.uptimeSeconds}s)
                </dd>
              </dl>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
