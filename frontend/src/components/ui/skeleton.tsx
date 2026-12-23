import * as React from "react";
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-field bg-surface-alt motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
