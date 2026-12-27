/* App state for the browser: owns the timer model, saving, sound, alerts and the clock tick. */
import { useSyncExternalStore } from "react";
import { toast } from "sonner";

import { audio } from "./audio";
import { BREAK_TIPS, companion, soundName, type AccentId, ACCENTS } from "./catalog";
import { BurrowTimer, freshState, type BellId, type BurrowState, type SoundId, type TimerEvent } from "./model";

const STATE_KEY = "bunny-burrow:v8";
const UI_KEY = "bunny-burrow:ui";

export interface Ui {
  dark: boolean;
  accent: AccentId;
  focusView: boolean;
}

export interface Snapshot {
  ready: boolean;
  state: BurrowState;
  ui: Ui;
  audioBlocked: boolean;
  previewing: SoundId | null;
  tip: string;
  duration: number;
  /** Bumps on every change so derived numbers recompute. */
  rev: number;
}

const DEFAULT_UI: Ui = { dark: false, accent: "rose", focusView: false };

let timer = new BurrowTimer();
let ui: Ui = { ...DEFAULT_UI };
let ready = false;
let rev = 0;
let tip = BREAK_TIPS[0] ?? "";
let lastSecond = -1;
const listeners = new Set<() => void>();

const build = (): Snapshot => ({
  ready,
  state: { ...timer.state },
  ui: { ...ui },
  audioBlocked: audio.blocked,
  previewing: audio.previewing,
  tip,
  duration: timer.duration(),
  rev: ++rev,
});
const SERVER_SNAPSHOT: Snapshot = {
  ready: false,
  state: freshState(),
  ui: DEFAULT_UI,
  audioBlocked: false,
  previewing: null,
  tip,
  duration: 1500000,
  rev: 0,
};
let snapshot: Snapshot = SERVER_SNAPSHOT;

function emit(): void {
  snapshot = build();
  listeners.forEach((listener) => listener());
}

function save(): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(timer.serialise()));
  } catch {
    // Private browsing or a full disk: the session still works, it just is not saved.
  }
}

function saveUi(): void {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify(ui));
  } catch {
    // See save().
  }
  applyTheme();
}

function applyTheme(): void {
  const root = document.documentElement;
  root.classList.toggle("dark", ui.dark);
  root.dataset["accent"] = ui.accent;
}

export const formatClock = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  return `${String(minutes).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

const modeLabel = (s: BurrowState): string =>
  s.mode === "focus" ? "Focus" : s.isLongBreak ? "Long break" : "Short break";

function updateChrome(): void {
  const s = timer.state;
  document.title = s.started
    ? `${formatClock(s.remaining)} · ${modeLabel(s)} — Bunny Burrow`
    : "Bunny Burrow — a cosy focus timer";
  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = s.running ? "playing" : s.started ? "paused" : "none";
  }
}

function syncAudio(fade?: number): void {
  const s = timer.state;
  const wanted: SoundId = s.running ? (s.mode === "focus" ? s.activeSound : s.breakSound) : "none";
  audio.setVolume(s.volume);
  audio.setDesired(wanted, fade ?? (s.fadeAudio ? 1.5 : 0.1));
}

function notify(title: string, body: string): void {
  if (!timer.state.notificationsEnabled || !("Notification" in window)) return;
  if (Notification.permission !== "granted" || document.visibilityState === "visible") return;
  try {
    new Notification(title, { body, icon: "/icons/icon-192.png", tag: "bunny-burrow-finish" });
  } catch {
    // Some phones only allow notifications from an installed app.
  }
}

function handleEvents(events: TimerEvent[], live: boolean): void {
  const last = events[events.length - 1];
  if (!last) return;
  const s = timer.state;
  if (events.some((event) => event.type === "focus-complete")) {
    tip = BREAK_TIPS[Math.floor(Math.random() * BREAK_TIPS.length)] ?? tip;
  }
  // After a long absence, catch up quietly instead of ringing overdue bells.
  if (!live) return;
  if (s.bellEnabled) audio.playBell(s.bell, s.bellVolume);
  if (last.type === "focus-complete") {
    const name = companion(s.chosen).name;
    const rest = last.longBreak ? "Time for a long break." : "Time for a short break.";
    toast.success(`${name} joined your burrow`, { description: rest });
    notify("Focus session complete", `${name} joined your burrow. ${rest}`);
  } else {
    toast("Break finished", { description: "Ready when you are." });
    notify("Break finished", "Ready for your next focus session?");
  }
}

function tick(force = false): void {
  if (!ready) return;
  const now = Date.now();
  const s = timer.state;
  const wasRunning = s.running;
  const events = wasRunning ? timer.advance(now) : [];
  const pruned = wasRunning ? 0 : timer.prune(now);
  const second = Math.ceil(s.remaining / 1000);
  if (!force && !events.length && !pruned && second === lastSecond) return;
  lastSecond = second;
  if (events.length) {
    const last = events[events.length - 1];
    handleEvents(events, !!last && now - last.at < 30000);
    syncAudio();
    save();
  } else if (pruned) save();
  updateChrome();
  emit();
}

/** Runs a change against the model, then saves and refreshes the screen. */
function change(fn: (model: BurrowTimer) => void, options: { audio?: boolean } = {}): void {
  fn(timer);
  save();
  if (options.audio) syncAudio();
  updateChrome();
  emit();
}

let started = false;
function hydrate(): void {
  if (started) return;
  started = true;
  try {
    timer = new BurrowTimer(JSON.parse(localStorage.getItem(STATE_KEY) ?? "null"));
  } catch {
    timer = new BurrowTimer();
  }
  try {
    const saved = JSON.parse(localStorage.getItem(UI_KEY) ?? "null") as Partial<Ui> | null;
    if (saved) {
      ui = {
        dark: saved.dark === true,
        accent: ACCENTS.some((item) => item.id === saved.accent) ? (saved.accent as AccentId) : "rose",
        focusView: false,
      };
    } else {
      ui = { ...DEFAULT_UI, dark: window.matchMedia("(prefers-color-scheme: dark)").matches };
    }
  } catch {
    ui = { ...DEFAULT_UI };
  }
  applyTheme();
  audio.onChange = emit;
  ready = true;
  // Sessions that finished while the app was closed are credited quietly.
  handleEvents(timer.advance(Date.now()), false);
  save();
  syncAudio();
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: "Focus session", artist: "Bunny Burrow" });
    navigator.mediaSession.setActionHandler("play", () => actions.toggle());
    navigator.mediaSession.setActionHandler("pause", () => actions.toggle());
  }
  setInterval(() => tick(), 250);
  document.addEventListener("visibilitychange", () => tick(true));
  window.addEventListener("storage", (event) => {
    // Another tab saved: adopt it unless this tab is the one running the session.
    if (event.key !== STATE_KEY || timer.state.running || !event.newValue) return;
    try {
      timer = new BurrowTimer(JSON.parse(event.newValue));
      emit();
    } catch {
      // Ignore a half-written value.
    }
  });
  updateChrome();
  emit();
}

export const actions = {
  hydrate,
  toggle(): void {
    const now = Date.now();
    if (timer.state.running) {
      change((model) => void model.pause(now), { audio: true });
    } else {
      void audio.unlock();
      audio.stopPreview();
      change((model) => model.start(now), { audio: true });
    }
  },
  stop(): void {
    change((model) => model.stop(), { audio: true });
  },
  skipBreak(): void {
    change((model) => void model.skipBreak(), { audio: true });
  },
  setMode(mode: "focus" | "break" | "long"): void {
    change((model) => void model.setMode(mode));
  },
  update(fn: (model: BurrowTimer) => void): void {
    change(fn);
  },
  set(patch: Partial<BurrowState>): void {
    change((model) => Object.assign(model.state, patch));
  },
  setSound(target: "focus" | "break", id: SoundId): void {
    change(
      (model) => {
        if (target === "focus") {
          model.state.sound = id;
          model.state.activeSound = id;
        } else model.state.breakSound = id;
      },
      { audio: true },
    );
  },
  setVolume(volume: number): void {
    timer.state.volume = volume;
    audio.setVolume(volume);
    save();
    emit();
  },
  setBell(id: BellId): void {
    change((model) => (model.state.bell = id));
    audio.playBell(id, timer.state.bellVolume);
  },
  previewBell(): void {
    audio.playBell(timer.state.bell, timer.state.bellVolume);
  },
  preview(id: SoundId): void {
    audio.setVolume(timer.state.volume);
    audio.preview(id);
  },
  stopPreview(): void {
    audio.stopPreview();
  },
  resumeSound(): void {
    void audio.unlock();
  },
  setUi(patch: Partial<Ui>): void {
    ui = { ...ui, ...patch };
    saveUi();
    emit();
  },
  toggleFocusView(): void {
    actions.setUi({ focusView: !ui.focusView });
  },
  async enableNotifications(enabled: boolean): Promise<string | null> {
    if (!enabled) {
      change((model) => (model.state.notificationsEnabled = false));
      return null;
    }
    if (!("Notification" in window)) return "Notifications are not supported by this browser.";
    const permission =
      Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permission !== "granted") {
      return "Notifications are blocked. You can allow them in your browser's site settings.";
    }
    change((model) => (model.state.notificationsEnabled = true));
    return null;
  },
  exportBackup(): string {
    return JSON.stringify(timer.buildBackup(), null, 2);
  },
  importBackup(text: string): void {
    const restored = BurrowTimer.fromBackup(JSON.parse(text));
    timer = restored;
    save();
    syncAudio();
    updateChrome();
    emit();
  },
  stats: () => timer.stats(),
  achievements: () => timer.achievements(),
  soundName,
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useBurrow(): Snapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => SERVER_SNAPSHOT,
  );
}

export { modeLabel };
