import { createFileRoute } from "@tanstack/react-router";
import { Award, Check } from "lucide-react";

import { Bunny, PageHeader, Panel } from "@/components/burrow/bunny";
import { ACHIEVEMENTS, COMPANIONS } from "@/lib/burrow/catalog";
import { actions, useBurrow } from "@/lib/burrow/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/burrow")({
  head: () => ({
    meta: [
      { title: "Your burrow — Bunny Burrow" },
      { name: "description", content: "The bunnies you earned today, your companion collection and achievement badges." },
      { property: "og:title", content: "Your burrow — Bunny Burrow" },
      { property: "og:description", content: "The bunnies you earned today, your companion collection and achievement badges." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BurrowPage,
});

function BurrowPage() {
  const { state, rev } = useBurrow();
  void rev;
  const stats = actions.stats();
  const unlocked = actions.achievements();

  return (
    <div>
      <PageHeader
        eyebrow="Your little burrow"
        title={`${state.earned.length} ${state.earned.length === 1 ? "bunny" : "bunnies"} in your burrow`}
        note="Every finished focus session welcomes a bunny. Bunnies stay for 24 hours."
      />

      <Panel className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-glow/70 to-transparent" />
        {state.earned.length === 0 ? (
          <p className="relative py-10 text-center text-sm text-muted-foreground">
            Finish a focus session to welcome your first bunny.
          </p>
        ) : (
          <ul className="relative flex flex-wrap items-end gap-x-3 gap-y-5 py-4">
            {state.earned.map((entry) => (
              <li key={entry.at} title={COMPANIONS[entry.bunny]?.name}>
                <Bunny index={entry.bunny} className="h-20 w-auto sm:h-24" />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <h2 className="mt-10 text-2xl font-medium">Pick your companion</h2>
      <p className="mt-1 text-sm text-muted-foreground">Switch at any point, even during a session.</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {COMPANIONS.map((item, index) => {
          const count = stats.bunnyCounts[index] ?? 0;
          const chosen = state.chosen === index;
          return (
            <li key={item.name}>
              <button
                type="button"
                aria-pressed={chosen}
                onClick={() => actions.set({ chosen: index })}
                className={cn(
                  "relative flex w-full cursor-pointer flex-col items-center rounded-3xl border bg-card px-3 pb-4 pt-5 text-center shadow-soft transition-colors hover:border-primary/40",
                  chosen && "border-primary bg-secondary",
                )}
              >
                {chosen ? (
                  <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3.5" />
                  </span>
                ) : null}
                <Bunny index={index} className={cn("h-24 w-auto", count === 0 && !chosen && "opacity-60")} />
                <span className="mt-2 font-display text-lg font-medium">{item.name}</span>
                <span className="text-xs text-muted-foreground">
                  {count === 0 ? "Not discovered yet" : `${count} ${count === 1 ? "session" : "sessions"} together`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-10 text-2xl font-medium">Little milestones</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((badge) => {
          const done = unlocked[badge.id] === true;
          return (
            <li key={badge.id} className={cn("flex items-center gap-3 rounded-3xl border bg-card p-4 shadow-soft", !done && "opacity-60")}>
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-full",
                  done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                <Award className="size-5" />
              </span>
              <div>
                <p className="font-medium">{badge.name}</p>
                <p className="text-xs text-muted-foreground">{done ? "Earned" : badge.note}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
