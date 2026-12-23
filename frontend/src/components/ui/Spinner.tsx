import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

function Spinner({
  className,
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span role="status" className="inline-flex items-center">
      <LoaderCircle
        aria-hidden="true"
        className={cn(
          "size-4 animate-spin motion-reduce:animate-none",
          className,
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export { Spinner };
