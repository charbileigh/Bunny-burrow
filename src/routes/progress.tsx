import { createFileRoute } from "@tanstack/react-router";

import { Bunny, PageHeader, Panel } from "@/components/burrow/bunny";
import { companion, soundName } from "@/lib/burrow/catalog";
import { actions, useBurrow } from "@/lib/burrow/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/progress")({
  head: () => ({
    meta: [
      { title: "Progress — Bunny Burrow" },
      { name: "description", content: "Your focus minutes, streak, weekly chart and today's sessions in Bunny Burrow." },
      { property: "og:title", content: "Progress — Bunny Burrow" },
      { property: "og:description", content: "Your focus minutes, streak, weekly chart and today's sessions in Bunny Burrow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProgressPage,
});

const hours = (minutes: number): string =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

function ProgressPage() {
  const { state, rev } = useBurrow();
  void rev;
  const stats = actions.stats();
  const peak = Math.max(60, ...stats.week.map((day) => day.minutes));
  const tiles = [
    { label: "Today", value: hours(stats.todayMinutes), note: `${stats.todaySessions} of ${state.dailyGoal} sessions` },
    { label: "This week", value: hours(stats.weekMinutes), note: `${stats.weekSessions} sessions` },
    { label: "Current streak", value: `${stats.streak} ${stats.streak === 1 ? "day" : "days"}`, note: "Days in a row with focus" },
    { label: "All time", value: hours(stats.totalMinutes), note: `${stats.totalSessions} sessions` },
  ];
  const sessions = [...state.history].reverse();

  return (
    <div>
      <PageHeader eyebrow="Your progress" title="The paths you've made" note="Saved privately on this device." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((tile) => (
          <Panel key={tile.label}>
            <p className="eyebrow">{tile.label}</p>
            <p className="mt-2 font-display text-2xl font-medium tabular-nums sm:text-3xl">{tile.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{tile.note}</p>
          </Panel>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel>
          <h2 className="text-xl font-medium">Last seven days</h2>
          <ul className="mt-6 flex h-48 items-end gap-2 sm:gap-4" aria-label="Focus minutes per day">
            {stats.week.map((day, index) => {
              const date = new Date(day.key + "T12:00:00");
              const today = index === stats.week.length - 1;
              return (
                <li key={day.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-xs tabular-nums text-muted-foreground">{day.minutes}</span>
                  <div
                    className={cn("w-full max-w-12 rounded-t-xl", today ? "bg-primary" : "bg-primary/35", day.minutes === 0 && "bg-track")}
                    style={{ height: `${Math.max(3, (day.minutes / peak) * 100)}%` }}
                    title={`${day.minutes} min`}
                  />
                  <span className={cn("text-xs", today ? "font-semibold text-foreground" : "text-muted-foreground")}>
                    {date.toLocaleDateString(undefined, { weekday: "short" })}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel>
          <h2 className="text-xl font-medium">Favourites</h2>
          <dl className="mt-4 space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-glow">
                <Bunny index={stats.favouriteBunny ?? state.chosen} className="mt-2 h-11 w-auto" />
              </span>
              <div>
                <dt className="text-xs text-muted-foreground">Favourite bunny</dt>
                <dd className="font-medium">
                  {stats.favouriteBunny === null ? "Not yet" : companion(stats.favouriteBunny).name}
                </dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Favourite sound</dt>
              <dd className="font-medium">{stats.favouriteSound ? soundName(stats.favouriteSound) : "Not yet"}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      <Panel className="mt-6">
        <h2 className="text-xl font-medium">Recent sessions</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Details stay for 24 hours, then only your totals are kept.
        </p>
        {sessions.length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">Finish a focus session and it will appear here.</p>
        ) : (
          <ul className="mt-4 divide-y">
            {sessions.map((session) => (
              <li key={session.at} className="flex items-center gap-3 py-3">
                <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-glow">
                  <Bunny index={session.bunny} className="mt-1.5 h-9 w-auto" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{session.task || "Focus session"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {new Date(session.at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })} ·{" "}
                    {soundName(session.sound)}
                  </p>
                </div>
                <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{session.minutes} min</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
