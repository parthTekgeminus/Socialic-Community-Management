import { useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Plain-words search. Results open on the directory page. */
export function SearchBox() {
  const navigate = useNavigate();
  const [text, setText] = useState("");

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const query = text.trim();
    if (query) navigate(`/businesses?q=${encodeURIComponent(query)}`);
  };

  return (
    <form
      role="search"
      onSubmit={submit}
      className="flex items-center gap-2 rounded-btn border border-line bg-surface p-1.5 pl-4 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-current"
    >
      <Search aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
      <input
        type="search"
        enterKeyHint="search"
        aria-label="What are you looking for?"
        placeholder="Wooden boxes"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-11 w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted"
      />
      <Button type="submit" size="lg">
        Search
      </Button>
    </form>
  );
}