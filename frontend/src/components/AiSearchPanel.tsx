import { useState, type SubmitEvent } from "react";
import { BadgeCheck, Search, Sparkles, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getApiErrorMessage } from "../services/apiClient";
import {
  runAiSearch,
  type AiSearchResponse,
} from "../services/searchApi";

export function AiSearchPanel({
  accessToken,
  category,
  city,
  onSelectBusinessId,
}: {
  accessToken?: string | null;
  category?: string;
  city?: string;
  onSelectBusinessId: (businessId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AiSearchResponse | null>(null);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const data = await runAiSearch({
        query: trimmed,
        category,
        city,
        accessToken,
      });
      setResponse(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Search is unavailable right now."));
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery("");
    setResponse(null);
    setError(null);
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
            />
            <Input
              aria-label="Ask the community directory"
              placeholder="Ask in plain words (e.g. find a software consultant in Pune)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={loading || !query.trim()}>
              {loading ? (
                <>
                  <Spinner label="Searching" />
                  Searching…
                </>
              ) : (
                <>
                  <Sparkles aria-hidden="true" />
                  Ask AI
                </>
              )}
            </Button>
            {(response || query) && (
              <Button
                type="button"
                variant="outline"
                onClick={handleClear}
                aria-label="Clear AI search"
              >
                <X aria-hidden="true" />
              </Button>
            )}
          </div>
        </form>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {response && (
          <div className="space-y-3 rounded-field border border-line bg-surface-alt/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Directory summary
              </p>
              <Badge variant="outline">
                {response.meta.fallbackUsed ? "Offline preview" : "Live AI"}
              </Badge>
            </div>
            <p className="text-sm leading-relaxed text-ink">
              {response.overview}
            </p>

            {response.results.length > 0 && (
              <ul className="grid gap-2 pt-1 sm:grid-cols-2">
                {response.results.map((item, idx) => (
                  <li key={item.businessId}>
                    <button
                      type="button"
                      onClick={() => onSelectBusinessId(item.businessId)}
                      className="flex w-full items-start justify-between gap-2 rounded-field border border-line bg-surface p-3 text-left transition hover:border-primary/50"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink">
                          <span className="text-xs text-ink-muted">
                            [{idx + 1}]
                          </span>
                          <span className="truncate">{item.businessName}</span>
                          {item.isVerified && (
                            <BadgeCheck
                              aria-label="Verified"
                              className="size-4 shrink-0 text-success"
                            />
                          )}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-ink-muted">
                          {item.category}
                          {item.city ? ` · ${item.city}` : ""}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}