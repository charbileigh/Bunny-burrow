import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, Maximize2, Minimize2, Music2, Pause, Play, RotateCcw, SkipForward, Target, Volume2 } from "lucide-react";

import { Bunny, Panel } from "@/components/burrow/bunny";
import { SoundSheet } from "@/components/burrow/sound-sheet";
import { TaskList } from "@/components/burrow/task-list";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { companion, soundInfo, soundName } from "@/lib/burrow/catalog";
import { actions, formatClock, useBurrow } from "@/lib/burrow/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bunny Burrow — a cosy focus timer" },
      {
        name: "description",
        content: "Start a focus session, watch your bunny grow, and take gentle breaks. A calm Pomodoro timer with focus music.",
      },
      { property: "og:title", content: "Bunny Burrow — a cosy focus timer" },
      {
        property: "og:description",
        content: "Start a focus session, watch your bunny grow, and take gentle breaks. A calm Pomodoro timer with focus music.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FocusPage,
});

const RING = 2 * Math.PI * 142;

function growthLabel(progress: number, onBreak: boolean): string {
  if (onBreak) return "Resting together";
  if (progress < 0.25) return "Little beginnings";
  if (progress < 0.6) return "Growing with you";
  if (progress < 0.9) return "Look at you grow";
  return "Almost there";
}

function Stage() {
  const { state, ui, duration, tip } = useBurrow();
  const onBreak = state.mode === "break";
  const progress = duration > 0 ? Math.min(1, Math.max(0, 1 - state.remaining / duration)) : 0;
  const activeTask = state.tasks.find((task) => task.id === state.activeTaskId);
  const mode = !onBreak ? "focus" : state.isLongBreak ? "long" : "break";
  const modes = [
    { id: "focus", label: "Focus" },
    { id: "break", label: "Short break" },
    { id: "long", label: "Long break" },
  ] as const;
  const name = companion(state.chosen).name;
  const primaryLabel = state.running
    ? "Pause"
    : state.started
      ? "Continue"
      : onBreak
        ? "Start break"
        : "Start focusing";

  return (
    <section
      className={cn(
        "relative flex flex-col items-center overflow-hidden rounded-[2rem] border bg-card px-5 py-7 text-center shadow-soft sm:px-10 sm:py-9",
        ui.focusView && "min-h-[calc(100vh-5rem)] justify-center border-transparent bg-transparent shadow-none",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-24 size-[30rem] -translate-x-1/2 rounded-full bg-glow opacity-60 blur-3xl"
      />
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-4 top-4 rounded-full text-muted-foreground"
        aria-label={ui.focusView ? "Leave focus view" : "Enter focus view"}
        onClick={() => actions.toggleFocusView()}
      >
        {ui.focusView ? <Minimize2 /> : <Maximize2 />}
      </Button>

      <div role="tablist" aria-label="Timer mode" className="relative inline-flex rounded-full bg-muted p-1">
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={mode === item.id}
            disabled={state.started && mode !== item.id}
            onClick={() => actions.setMode(item.id)}
            className={cn(
              "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:px-4",
              mode === item.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="relative mt-7 size-64 sm:size-80">
        <svg viewBox="0 0 300 300" className="size-full -rotate-90" aria-hidden>
          <circle cx="150" cy="150" r="142" fill="none" strokeWidth="5" className="stroke-track" />
          <circle
            cx="150"
            cy="150"
            r="142"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - progress)}
            className="stroke-primary transition-[stroke-dashoffset] duration-500 ease-linear"
          />
        </svg>
        <div className="absolute inset-3 grid place-items-end justify-center overflow-hidden rounded-full bg-linear-to-b from-glow/70 to-card pb-[9%]">
          <div
            className="origin-bottom transition-transform duration-1000 ease-out"
            style={{ transform: `scale(${onBreak ? 1 : 0.62 + 0.38 * progress})` }}
          >
            <Bunny index={state.chosen} eager className={cn("h-44 w-auto sm:h-56", state.running && "animate-hop")} />
          </div>
        </div>
      </div>

      <p className="eyebrow relative mt-5">
        {name} · {growthLabel(progress, onBreak)}
      </p>
      <p
        role="timer"
        aria-label="Time remaining"
        className="relative mt-1 font-display text-7xl font-medium tabular-nums tracking-tight sm:text-8xl"
      >
        {formatClock(state.remaining)}
      </p>
      <p className="relative mt-2 min-h-5 max-w-sm text-sm text-muted-foreground">
        {onBreak
          ? tip
          : activeTask
            ? `Focusing on: ${activeTask.title}`
            : state.started
              ? "Your bunny grows while you focus."
              : "Settle in. Your bunny grows while you focus."}
      </p>

      <div className="relative mt-6 flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          className="size-12 rounded-full"
          aria-label="Reset timer"
          disabled={!state.started}
          onClick={() => actions.stop()}
        >
          <RotateCcw />
        </Button>
        <Button size="lg" className="h-14 min-w-48 rounded-full px-8 text-base shadow-soft" onClick={() => actions.toggle()}>
          {state.running ? <Pause /> : <Play />}
          {primaryLabel}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-12 rounded-full"
          aria-label="Skip break"
          disabled={!onBreak}
          onClick={() => actions.skipBreak()}
        >
          <SkipForward />
        </Button>
      </div>

      <div className="relative mt-6 flex items-center gap-3 text-xs text-muted-foreground">
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: state.cycleLength }, (_, index) => (
            <span
              key={index}
              className={cn("size-2 rounded-full", index < state.cycleProgress ? "bg-primary" : "bg-track")}
            />
          ))}
        </div>
        <span>
          {state.cycleProgress} of {state.cycleLength} sessions before a long break
        </span>
      </div>
    </section>
  );
}

function SoundCard() {
  const { state, previewing } = useBurrow();
  const info = soundInfo(state.sound);
  const sampling = previewing === state.sound;
  return (
    <Panel>
      <div className="flex items-center justify-between">
        <h2 className="eyebrow font-sans">Focus sound</h2>
        <SoundSheet>
          <Button variant="link" className="h-auto p-0 text-sm">
            Browse library
          </Button>
        </SoundSheet>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Button
          variant="secondary"
          size="icon"
          className="size-11 shrink-0 rounded-full"
          disabled={state.sound === "none"}
          aria-label={sampling ? "Stop sample" : "Play a sample"}
          onClick={() => actions.preview(state.sound)}
        >
          {sampling ? <Pause /> : <Music2 />}
        </Button>
        <div className="min-w-0">
          <p className="truncate font-display text-xl font-medium">{soundName(state.sound)}</p>
          <p className="truncate text-sm text-muted-foreground">{info?.note ?? "No sound while you focus"}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Volume2 className="size-4 shrink-0 text-muted-foreground" />
        <Slider
          aria-label="Sound volume"
          value={[Math.round(state.volume * 100)]}
          max={100}
          step={1}
          onValueChange={(value) => actions.setVolume((value[0] ?? 0) / 100)}
        />
      </div>
      {state.shuffleFavourites && state.favourites.length > 0 ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Heart className="size-3" /> Shuffling your {state.favourites.length} favourites each session
        </p>
      ) : null}
    </Panel>
  );
}

function GoalCard() {
  const { state, rev } = useBurrow();
  void rev;
  const stats = actions.stats();
  const share = Math.min(1, stats.todaySessions / state.dailyGoal);
  return (
    <Panel>
      <div className="flex items-center justify-between">
        <h2 className="eyebrow font-sans">Today's goal</h2>
        <Link to="/progress" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          See progress
        </Link>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
          <Target className="size-5" />
        </span>
        <div>
          <p className="font-display text-xl font-medium">
            {stats.todaySessions} of {state.dailyGoal} sessions
          </p>
          <p className="text-sm text-muted-foreground">{stats.todayMinutes} min focused today</p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label="Daily goal"
        aria-valuemin={0}
        aria-valuemax={state.dailyGoal}
        aria-valuenow={Math.min(stats.todaySessions, state.dailyGoal)}
        className="mt-4 h-2 overflow-hidden rounded-full bg-track"
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${share * 100}%` }} />
      </div>
    </Panel>
  );
}

function FocusPage() {
  const { ui } = useBurrow();
  if (ui.focusView) return <Stage />;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Stage />
      <div className="space-y-6">
        <Panel>
          <h2 className="eyebrow mb-3 font-sans">Tasks</h2>
          <TaskList />
        </Panel>
        <SoundCard />
        <GoalCard />
      </div>
    </div>
  );
}
