import { useCallback, useEffect, useState } from "react";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Spinner } from "../components/ui/Spinner";
import { fetchBackendHealth } from "../services/healthApi";
import { useTenantStore } from "../stores/useTenantStore";
import type { HealthResponse } from "../types/health";

type Health =
  | { state: "loading" }
  | { state: "ok"; data: HealthResponse }
  | { state: "error"; message: string };

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-mono text-ink">{value}</dd>
    </div>
  );
}

export function StatusPage() {
  const tenant = useTenantStore((s) => s.tenant);
  const reloadTenant = useTenantStore((s) => s.bootstrap);
  const [health, setHealth] = useState<Health>({ state: "loading" });
  const [run, setRun] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchBackendHealth(controller.signal)
      .then((data) => setHealth({ state: "ok", data }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setHealth({
          state: "error",
          message: err instanceof Error ? err.message : "Could not reach the backend",
        });
      });
    return () => controller.abort();
  }, [run]);

  const refresh = useCallback(() => {
    setHealth({ state: "loading" });
    setRun((n) => n + 1);
    void reloadTenant();
  }, [reloadTenant]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl text-ink">System status</h1>
        <Button onClick={refresh} loading={health.state === "loading"}>
          Refresh
        </Button>
      </div>

      <div className="mt-6 space-y-5">
        {tenant && (
          <Card className="p-6">
            <h2 className="text-xl text-ink">Community</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Slug" value={tenant.slug} />
              <Row label="Community ID" value={tenant.communityId} />
              <Row label="Plan" value={tenant.planTier} />
              <Row label="Theme" value={tenant.branding.themeId ?? "default (no themeId set)"} />
              <Row
                label="Field schemas"
                value={`${tenant.dataSchemas.memberFields.length} member, ${tenant.dataSchemas.businessFields.length} business, ${tenant.dataSchemas.contactFields.length} contact`}
              />
            </dl>
          </Card>
        )}

        <Card className="p-6">
          <h2 className="text-xl text-ink">Backend</h2>
          {health.state === "loading" && (
            <p className="mt-4 flex items-center gap-2 text-ink-muted">
              <Spinner label="Checking backend" /> Checking…
            </p>
          )}
          {health.state === "error" && (
            <div className="mt-4">
              <Alert tone="error" title="Backend unreachable">
                {health.message}
              </Alert>
            </div>
          )}
          {health.state === "ok" && (
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Service" value={health.data.service} />
              <Row label="Environment" value={health.data.environment} />
              <Row
                label="Database"
                value={`${health.data.database.name} (${health.data.database.connected ? "connected" : "degraded"})`}
              />
              <Row label="Models" value={String(health.data.database.registeredModels)} />
              <Row label="Uptime" value={`${health.data.uptimeSeconds}s`} />
            </dl>
          )}
        </Card>
      </div>
    </div>
  );
}
