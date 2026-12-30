import type { ReactNode } from "react";
import { TradePattern } from "../components/TradePattern";

/** A picture on one side and a form on the other. Stacked on phones. */
export function SplitScreen({
  picture,
  children,
}: {
  picture: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100dvh-4rem-1px)] grid-rows-[auto_1fr] lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      <aside className="relative isolate flex flex-col justify-center overflow-hidden bg-primary px-4 pt-6 pb-12 text-on-primary sm:px-10 lg:py-12">
        <TradePattern />
        {picture}
      </aside>
      <section className="relative -mt-6 flex justify-center rounded-t-3xl bg-page px-4 pt-8 pb-12 sm:px-6 lg:mt-0 lg:items-center lg:rounded-none lg:py-12">
        <div className="w-full max-w-md">{children}</div>
      </section>
    </div>
  );
}
