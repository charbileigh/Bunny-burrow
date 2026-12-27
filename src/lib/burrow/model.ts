/* Pure Bunny Burrow model: timer recovery, history, goals, tasks and local backups. */

export const DAY = 24 * 60 * 60 * 1000;
const HISTORY_LIMIT = 500;
export const COMPANION_COUNT = 13;

export const SOUND_IDS = [
  "lofi_petal_study",
  "lofi_moonlit_notes",
  "lofi_cocoa_break",
  "jazz_velvet_swing",
  "jazz_bossa_bloom",
  "jazz_sunday_sax",
  "piano_morning",
  "acoustic_sleepy_strings",
  "dream_cloud_waltz",
  "ambient_starlight_float",
  "chill_sunset_tape",
  "synth_candy_circuit",
  "nature_rainfall",
  "nature_forest_morning",
  "nature_fireside",
  "noise_brown",
  "noise_pink",
  "noise_white",
  "none",
] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export const BELL_IDS = ["bell_bowl", "bell_chime", "bell_glass", "bell_kalimba", "bell_temple"] as const;
export type BellId = (typeof BELL_IDS)[number];

/** Sound and bell names used by the earlier Bunny Burrow, so its backups still restore. */
const LEGACY_SOUNDS: Record<string, SoundId> = {
  fire: "nature_fireside",
  beach: "noise_brown",
  ocean: "noise_brown",
  stream: "noise_pink",
  rain: "nature_rainfall",
  forest: "nature_forest_morning",
  forest_trees: "nature_forest_morning",
  lofi_petal: "lofi_petal_study",
  lofi_moon: "lofi_moonlit_notes",
  lofi_cocoa: "lofi_cocoa_break",
  lofi_rainy_window: "lofi_petal_study",
  lofi_lavender_evening: "lofi_moonlit_notes",
  lofi_sunday_sketchbook: "lofi_cocoa_break",
  lofi_jazz_cafe: "jazz_velvet_swing",
  lofi_cloud_waltz: "dream_cloud_waltz",
  lofi_pixel_night: "synth_candy_circuit",
  lofi_neon_bloom: "synth_candy_circuit",
  lofi_vinyl_keys: "lofi_petal_study",
  lofi_sleepy_strings: "acoustic_sleepy_strings",
  lofi_music_box: "dream_cloud_waltz",
  jazz_midnight_sax: "jazz_sunday_sax",
  jazz_brass_parade: "jazz_velvet_swing",
  jazz_piano_ballad: "piano_morning",
  synthwave_arcade_drive: "synth_candy_circuit",
  synthwave_cosmic_drift: "ambient_starlight_float",
  chillwave_sunset_tape: "chill_sunset_tape",
  chillwave_aqua_dream: "ambient_starlight_float",
  chillwave_pastel_dusk: "chill_sunset_tape",
};
const LEGACY_BELLS: Record<string, BellId> = {
  bell_twinkle: "bell_kalimba",
  bell_harbour: "bell_temple",
  bell_clock_duet: "bell_chime",
};

export interface Preset {
  name: string;
  focus: number;
  break: number;
  longBreak: number;
  cycle: number;
}

export const BUILTIN_PRESETS: Record<string, Preset> = {
  gentle: { name: "Gentle Start", focus: 10, break: 2, longBreak: 10, cycle: 4 },
  quick: { name: "Quick Task", focus: 15, break: 3, longBreak: 10, cycle: 4 },
  study: { name: "Study Sprint", focus: 25, break: 5, longBreak: 15, cycle: 4 },
  steady: { name: "Steady Pace", focus: 30, break: 5, longBreak: 20, cycle: 4 },
  creative: { name: "Creative Flow", focus: 45, break: 10, longBreak: 20, cycle: 3 },
  deep: { name: "Deep Work", focus: 50, break: 10, longBreak: 25, cycle: 3 },
  hour: { name: "Focus Hour", focus: 60, break: 10, longBreak: 30, cycle: 2 },
  extended: { name: "Extended Focus", focus: 90, break: 15, longBreak: 30, cycle: 2 },
};

export interface Session {
  at: number;
  minutes: number;
  task: string;
  bunny: number;
  sound: SoundId;
}
export interface Earned {
  bunny: number;
  at: number;
}
export interface Task {
  id: string;
  title: string;
  done: boolean;
  sessions: number;
}
export interface DayTotal {
  sessions: number;
  minutes: number;
}
export interface Progress {
  days: Record<string, DayTotal>;
  bunnies: number[];
  sounds: Partial<Record<SoundId, number>>;
  morning: boolean;
  quiet: boolean;
}

export interface BurrowState {
  version: 8;
  mode: "focus" | "break";
  running: boolean;
  started: boolean;
  isLongBreak: boolean;
  remaining: number;
  deadline: number;
  focusMinutes: number;
  breakMinutes: number;
  longBreakMinutes: number;
  cycleLength: number;
  cycleProgress: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  chosen: number;
  earned: Earned[];
  earnedTotal: number;
  history: Session[];
  progress: Progress;
  tasks: Task[];
  activeTaskId: string | null;
  dailyGoal: number;
  sound: SoundId;
  activeSound: SoundId;
  breakSound: SoundId;
  favourites: SoundId[];
  shuffleFavourites: boolean;
  fadeAudio: boolean;
  bell: BellId;
  volume: number;
  bellVolume: number;
  bellEnabled: boolean;
  notificationsEnabled: boolean;
  customPresets: Preset[];
}

export type TimerEvent =
  | { type: "focus-complete"; at: number; longBreak: boolean }
  | { type: "break-complete"; at: number };

type Raw = Record<string, unknown>;
const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null;

const integer = (value: unknown, fallback: number, min: number, max: number): number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max ? value : fallback;
const level = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback;
const cleanText = (value: unknown, limit: number): string =>
  typeof value === "string" ? value.trim().slice(0, limit) : "";

const toSound = (value: unknown, fallback: SoundId): SoundId => {
  if (typeof value !== "string") return fallback;
  if ((SOUND_IDS as readonly string[]).includes(value)) return value as SoundId;
  return LEGACY_SOUNDS[value] ?? fallback;
};
const toBell = (value: unknown, fallback: BellId): BellId => {
  if (typeof value !== "string") return fallback;
  if ((BELL_IDS as readonly string[]).includes(value)) return value as BellId;
  return LEGACY_BELLS[value] ?? fallback;
};

export const localDateKey = (timestamp: number | Date): string => {
  const date = new Date(timestamp);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};
const dayOffsetKey = (now: number | Date, offset: number): string => {
  const date = new Date(now);
  // Calendar arithmetic also works on 23- and 25-hour daylight-saving days.
  date.setDate(date.getDate() - offset);
  return localDateKey(date);
};

// Expired sessions retain only totals, never task text or individual timestamps.
const emptyProgress = (): Progress => ({
  days: {},
  bunnies: Array<number>(COMPANION_COUNT).fill(0),
  sounds: {},
  morning: false,
  quiet: false,
});

function addToProgress(progress: Progress, entry: Session): void {
  const key = localDateKey(entry.at);
  const day = (progress.days[key] ??= { sessions: 0, minutes: 0 });
  day.sessions++;
  day.minutes += entry.minutes;
  progress.bunnies[entry.bunny] = (progress.bunnies[entry.bunny] ?? 0) + 1;
  progress.sounds[entry.sound] = (progress.sounds[entry.sound] ?? 0) + 1;
  progress.morning ||= new Date(entry.at).getHours() < 9;
  progress.quiet ||= entry.sound === "none";
}

function normaliseProgress(raw: unknown): Progress {
  const progress = emptyProgress();
  if (!isRecord(raw)) return progress;
  const days = isRecord(raw["days"]) ? raw["days"] : {};
  for (const [key, day] of Object.entries(days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || localDateKey(new Date(key + "T12:00:00")) !== key) continue;
    if (!isRecord(day)) continue;
    const sessions = integer(day["sessions"], 0, 0, 1000000);
    const minutes = integer(day["minutes"], 0, 0, 120000000);
    if (sessions && minutes) progress.days[key] = { sessions, minutes };
  }
  const bunnies = Array.isArray(raw["bunnies"]) ? (raw["bunnies"] as unknown[]) : [];
  progress.bunnies = progress.bunnies.map((_, index) => integer(bunnies[index], 0, 0, 1000000));
  const sounds = isRecord(raw["sounds"]) ? raw["sounds"] : {};
  for (const [name, value] of Object.entries(sounds)) {
    const count = integer(value, 0, 0, 1000000);
    const id = toSound(name, "none");
    if (count && (id !== "none" || name === "none")) progress.sounds[id] = (progress.sounds[id] ?? 0) + count;
  }
  progress.morning = raw["morning"] === true;
  progress.quiet = raw["quiet"] === true;
  return progress;
}

export function freshState(): BurrowState {
  return {
    version: 8,
    mode: "focus",
    running: false,
    started: false,
    isLongBreak: false,
    remaining: 1500000,
    deadline: 0,
    focusMinutes: 25,
    breakMinutes: 5,
    longBreakMinutes: 15,
    cycleLength: 4,
    cycleProgress: 0,
    autoStartBreaks: true,
    autoStartFocus: false,
    chosen: 0,
    earned: [],
    earnedTotal: 0,
    history: [],
    progress: emptyProgress(),
    tasks: [],
    activeTaskId: null,
    dailyGoal: 4,
    sound: "lofi_petal_study",
    activeSound: "lofi_petal_study",
    breakSound: "none",
    favourites: ["lofi_petal_study", "nature_rainfall"],
    shuffleFavourites: false,
    fadeAudio: true,
    bell: "bell_bowl",
    volume: 0.5,
    bellVolume: 0.7,
    bellEnabled: true,
    notificationsEnabled: false,
    customPresets: [],
  };
}

function normaliseHistory(raw: unknown): Session[] {
  if (!Array.isArray(raw)) return [];
  const list: Session[] = [];
  for (const entry of raw as unknown[]) {
    if (!isRecord(entry)) continue;
    const at = entry["at"];
    if (typeof at !== "number" || !Number.isFinite(at) || !Number.isFinite(new Date(at).getTime())) continue;
    list.push({
      at,
      minutes: integer(entry["minutes"], 25, 1, 120),
      task: cleanText(entry["task"], 100),
      bunny: integer(entry["bunny"], 0, 0, COMPANION_COUNT - 1),
      sound: toSound(entry["sound"], "none"),
    });
  }
  return list.sort((a, b) => a.at - b.at).slice(-HISTORY_LIMIT);
}

function normalisePresets(raw: unknown): Preset[] {
  if (!Array.isArray(raw)) return [];
  const list: Preset[] = [];
  for (const preset of raw as unknown[]) {
    if (!isRecord(preset)) continue;
    const name = cleanText(preset["name"], 24);
    if (!name) continue;
    list.push({
      name,
      focus: integer(preset["focus"], 25, 1, 120),
      break: integer(preset["break"], 5, 1, 60),
      longBreak: integer(preset["longBreak"], 15, 1, 60),
      cycle: integer(preset["cycle"], 4, 2, 8),
    });
  }
  return list.slice(-8);
}

function normaliseTasks(raw: unknown): Task[] {
  if (!Array.isArray(raw)) return [];
  const list: Task[] = [];
  for (const task of raw as unknown[]) {
    if (!isRecord(task)) continue;
    const title = cleanText(task["title"], 100);
    const id = cleanText(task["id"], 40);
    if (!title || !id || list.some((item) => item.id === id)) continue;
    list.push({ id, title, done: task["done"] === true, sessions: integer(task["sessions"], 0, 0, 100000) });
  }
  return list.slice(-50);
}

const SUPPORTED = [3, 4, 5, 6, 7, 8];

export class BurrowTimer {
  state: BurrowState = freshState();

  constructor(raw?: unknown, now: number = Date.now()) {
    if (!isRecord(raw) || !SUPPORTED.includes(raw["version"] as number)) return;
    const s = this.state;
    const legacy = raw["version"] !== 8;
    s.focusMinutes = integer(raw["focusMinutes"], 25, 1, 120);
    s.breakMinutes = integer(raw["breakMinutes"], 5, 1, 60);
    s.longBreakMinutes = integer(raw["longBreakMinutes"], 15, 1, 60);
    s.cycleLength = integer(raw["cycleLength"], 4, 2, 8);
    s.cycleProgress = integer(raw["cycleProgress"], 0, 0, s.cycleLength - 1);
    s.autoStartBreaks = raw["autoStartBreaks"] !== false;
    s.autoStartFocus = raw["autoStartFocus"] === true;
    s.chosen = integer(raw["chosen"], 0, 0, COMPANION_COUNT - 1);
    s.sound = toSound(legacy ? raw["ambience"] : raw["sound"], s.sound);
    s.activeSound = toSound(legacy ? raw["activeAmbience"] : raw["activeSound"], s.sound);
    s.breakSound = toSound(legacy ? raw["breakAmbience"] : raw["breakSound"], "none");
    const favourites = raw["favourites"];
    if (Array.isArray(favourites)) {
      const mapped = (favourites as unknown[]).map((item) => toSound(item, "none")).filter((id) => id !== "none");
      s.favourites = [...new Set(mapped)].slice(0, 24);
    }
    s.shuffleFavourites = raw["shuffleFavourites"] === true;
    s.fadeAudio = raw["fadeAudio"] !== false;
    s.bell = toBell(raw["bell"], s.bell);
    s.volume = level(raw["volume"], s.volume);
    s.bellVolume = level(raw["bellVolume"], s.bellVolume);
    s.bellEnabled = raw["bellEnabled"] !== false;
    s.notificationsEnabled = raw["notificationsEnabled"] === true;
    s.dailyGoal = integer(raw["dailyGoal"], 4, 1, 20);
    s.customPresets = normalisePresets(raw["customPresets"]);
    s.history = normaliseHistory(raw["history"]);
    s.progress = legacy && raw["version"] !== 7 ? emptyProgress() : normaliseProgress(raw["progress"]);
    s.tasks = normaliseTasks(raw["tasks"]);
    const legacyTask = legacy ? cleanText(raw["task"], 100) : "";
    if (legacyTask) s.tasks.push({ id: "legacy", title: legacyTask, done: false, sessions: 0 });
    const active = legacyTask ? "legacy" : raw["activeTaskId"];
    s.activeTaskId = s.tasks.some((task) => task.id === active) ? (active as string) : null;

    const migratedAt = typeof raw["savedAt"] === "number" && Number.isFinite(raw["savedAt"]) ? raw["savedAt"] : now;
    const earned: Earned[] = [];
    if (Array.isArray(raw["earned"])) {
      for (const entry of raw["earned"] as unknown[]) {
        if (typeof entry === "number" && Number.isInteger(entry)) earned.push({ bunny: entry, at: migratedAt });
        else if (isRecord(entry) && Number.isInteger(entry["bunny"]) && Number.isFinite(entry["at"]))
          earned.push({ bunny: entry["bunny"] as number, at: entry["at"] as number });
      }
    }
    s.earned = earned.filter((entry) => entry.bunny >= 0 && entry.bunny < COMPANION_COUNT).slice(-100);
    s.earnedTotal = integer(raw["earnedTotal"], Math.max(s.earned.length, s.history.length), 0, 1000000);
    s.mode = raw["mode"] === "break" ? "break" : "focus";
    s.isLongBreak = s.mode === "break" && raw["isLongBreak"] === true;
    s.started = raw["started"] === true;
    const remaining = raw["remaining"];
    s.remaining =
      typeof remaining === "number" && Number.isFinite(remaining)
        ? Math.max(0, Math.min(this.duration(), remaining))
        : this.duration();
    const deadline = raw["deadline"];
    if (raw["running"] === true && s.started && typeof deadline === "number" && Number.isFinite(deadline) && deadline > 0) {
      s.running = true;
      s.deadline = deadline;
    }
    this.prune(now);
  }

  duration(): number {
    const s = this.state;
    if (s.mode === "focus") return s.focusMinutes * 60000;
    return (s.isLongBreak ? s.longBreakMinutes : s.breakMinutes) * 60000;
  }

  activeTask(): Task | null {
    return this.state.tasks.find((task) => task.id === this.state.activeTaskId) ?? null;
  }

  prune(now: number = Date.now()): number {
    const s = this.state;
    const before = s.earned.length + s.history.length;
    s.earned = s.earned.filter((entry) => now - entry.at < DAY);
    s.history = s.history.filter((entry) => {
      if (now - entry.at < DAY) return true;
      addToProgress(s.progress, entry);
      return false;
    });
    return before - s.earned.length - s.history.length;
  }

  chooseSessionSound(random: () => number = Math.random): SoundId {
    const s = this.state;
    if (s.shuffleFavourites && s.favourites.length) {
      const index = Math.min(s.favourites.length - 1, Math.floor(random() * s.favourites.length));
      s.activeSound = s.favourites[index] ?? s.sound;
    } else {
      s.activeSound = s.sound;
    }
    return s.activeSound;
  }

  /** Moves the clock forward, crediting each finished focus session exactly once. */
  advance(now: number = Date.now()): TimerEvent[] {
    const s = this.state;
    const events: TimerEvent[] = [];
    this.prune(now);
    while (s.running && now >= s.deadline) {
      const at = s.deadline;
      if (s.mode === "focus") {
        const task = this.activeTask();
        s.earned.push({ bunny: s.chosen, at });
        s.earned = s.earned.slice(-100);
        s.earnedTotal++;
        s.history.push({ at, minutes: s.focusMinutes, task: task?.title ?? "", bunny: s.chosen, sound: s.activeSound });
        if (task) task.sessions++;
        // Keep summary totals even if an unusually busy day reaches the detail limit.
        while (s.history.length > HISTORY_LIMIT) {
          const oldest = s.history.shift();
          if (oldest) addToProgress(s.progress, oldest);
        }
        s.cycleProgress++;
        s.isLongBreak = s.cycleProgress >= s.cycleLength;
        if (s.isLongBreak) s.cycleProgress = 0;
        s.mode = "break";
        const length = (s.isLongBreak ? s.longBreakMinutes : s.breakMinutes) * 60000;
        if (s.autoStartBreaks) {
          s.deadline = at + length;
        } else {
          s.running = false;
          s.started = false;
          s.deadline = 0;
          s.remaining = length;
        }
        events.push({ type: "focus-complete", at, longBreak: s.isLongBreak });
      } else {
        s.mode = "focus";
        s.isLongBreak = false;
        // Only roll straight into another session when someone is actually there.
        if (s.autoStartFocus && now - at < 60000) {
          this.chooseSessionSound();
          s.deadline = at + s.focusMinutes * 60000;
        } else {
          s.running = false;
          s.started = false;
          s.deadline = 0;
          s.remaining = s.focusMinutes * 60000;
        }
        events.push({ type: "break-complete", at });
      }
    }
    // Recovered sessions may themselves be over 24 hours old.
    this.prune(now);
    if (s.running) s.remaining = Math.max(0, Math.min(this.duration(), s.deadline - now));
    return events;
  }

  start(now: number = Date.now(), random: () => number = Math.random): void {
    if (!this.state.started && this.state.mode === "focus") this.chooseSessionSound(random);
    this.state.running = true;
    this.state.started = true;
    this.state.deadline = now + this.state.remaining;
  }

  pause(now: number = Date.now()): TimerEvent[] {
    const events = this.advance(now);
    this.state.running = false;
    return events;
  }

  /** Abandons the session: back to a fresh focus timer, no bunny earned. */
  stop(): void {
    const s = this.state;
    s.mode = "focus";
    s.isLongBreak = false;
    s.running = false;
    s.started = false;
    s.deadline = 0;
    s.remaining = s.focusMinutes * 60000;
  }

  /** Ends a break early and gets the next focus session ready. */
  skipBreak(): boolean {
    if (this.state.mode !== "break") return false;
    this.stop();
    return true;
  }

  /** Switches between focus and breaks by hand, only while nothing is in progress. */
  setMode(mode: "focus" | "break" | "long"): boolean {
    const s = this.state;
    if (s.started) return false;
    s.mode = mode === "focus" ? "focus" : "break";
    s.isLongBreak = mode === "long";
    s.remaining = this.duration();
    return true;
  }

  applyPreset(preset: Partial<Preset> | undefined): boolean {
    if (this.state.started || !preset) return false;
    const s = this.state;
    s.focusMinutes = integer(preset.focus, s.focusMinutes, 1, 120);
    s.breakMinutes = integer(preset.break, s.breakMinutes, 1, 60);
    s.longBreakMinutes = integer(preset.longBreak, s.longBreakMinutes, 1, 60);
    s.cycleLength = integer(preset.cycle, s.cycleLength, 2, 8);
    s.cycleProgress = 0;
    s.mode = "focus";
    s.isLongBreak = false;
    s.remaining = this.duration();
    return true;
  }

  saveCustomPreset(name: string): Preset | null {
    const s = this.state;
    const preset: Preset = {
      name: cleanText(name, 24),
      focus: s.focusMinutes,
      break: s.breakMinutes,
      longBreak: s.longBreakMinutes,
      cycle: s.cycleLength,
    };
    if (!preset.name) return null;
    s.customPresets = s.customPresets.filter((item) => item.name.toLowerCase() !== preset.name.toLowerCase());
    s.customPresets.push(preset);
    s.customPresets = s.customPresets.slice(-8);
    return preset;
  }

  toggleFavourite(sound: SoundId): boolean {
    if (sound === "none") return false;
    const s = this.state;
    if (s.favourites.includes(sound)) s.favourites = s.favourites.filter((item) => item !== sound);
    else s.favourites = [...s.favourites, sound].slice(-24);
    return s.favourites.includes(sound);
  }

  addTask(title: string, id: string): Task | null {
    const clean = cleanText(title, 100);
    if (!clean) return null;
    const task: Task = { id, title: clean, done: false, sessions: 0 };
    this.state.tasks = [...this.state.tasks, task].slice(-50);
    if (!this.activeTask() || this.activeTask()?.done) this.state.activeTaskId = id;
    return task;
  }

  toggleTask(id: string): void {
    const s = this.state;
    const task = s.tasks.find((item) => item.id === id);
    if (!task) return;
    task.done = !task.done;
    if (task.done && s.activeTaskId === id) s.activeTaskId = s.tasks.find((item) => !item.done)?.id ?? null;
  }

  removeTask(id: string): void {
    const s = this.state;
    s.tasks = s.tasks.filter((item) => item.id !== id);
    if (s.activeTaskId === id) s.activeTaskId = s.tasks.find((item) => !item.done)?.id ?? null;
  }

  clearBurrow(): void {
    this.state.earned = [];
    this.state.earnedTotal = 0;
  }

  clearHistory(): void {
    this.state.history.forEach((entry) => addToProgress(this.state.progress, entry));
    this.state.history = [];
  }

  stats(now: number = Date.now()) {
    const progress = normaliseProgress(this.state.progress);
    this.state.history.forEach((entry) => addToProgress(progress, entry));
    const today = localDateKey(now);
    const weekKeys = Array.from({ length: 7 }, (_, index) => dayOffsetKey(now, 6 - index));
    const dayOf = (key: string): DayTotal => progress.days[key] ?? { sessions: 0, minutes: 0 };
    const allDayMinutes: Record<string, number> = {};
    for (const [key, day] of Object.entries(progress.days)) allDayMinutes[key] = day.minutes;
    let streak = 0;
    for (let offset = 0; offset < 366; offset++) {
      if ((allDayMinutes[dayOffsetKey(now, offset)] ?? 0) > 0) streak++;
      else if (offset === 0) continue;
      else break;
    }
    const bunnyCounts = progress.bunnies;
    const most = Math.max(...bunnyCounts);
    const soundEntries = Object.entries(progress.sounds) as [SoundId, number][];
    soundEntries.sort((a, b) => b[1] - a[1]);
    return {
      todaySessions: dayOf(today).sessions,
      todayMinutes: dayOf(today).minutes,
      weekSessions: weekKeys.reduce((sum, key) => sum + dayOf(key).sessions, 0),
      weekMinutes: weekKeys.reduce((sum, key) => sum + dayOf(key).minutes, 0),
      totalSessions: bunnyCounts.reduce((sum, count) => sum + count, 0),
      totalMinutes: Object.values(allDayMinutes).reduce((sum, minutes) => sum + minutes, 0),
      morning: progress.morning,
      quiet: progress.quiet,
      streak,
      favouriteBunny: most > 0 ? bunnyCounts.indexOf(most) : null,
      favouriteSound: soundEntries[0]?.[0] ?? null,
      week: weekKeys.map((key) => ({ key, ...dayOf(key) })),
      bunnyCounts,
      allDayMinutes,
    };
  }

  achievements(now: number = Date.now()): Record<string, boolean> {
    const stats = this.stats(now);
    return {
      first_hop: stats.totalSessions >= 1,
      cosy_morning: stats.morning,
      deep_burrow: Object.values(stats.allDayMinutes).some((minutes) => minutes >= 100),
      little_routine: Object.keys(stats.allDayMinutes).some((key) => {
        const date = new Date(key + "T12:00:00");
        return [0, 1, 2].every((offset) => (stats.allDayMinutes[dayOffsetKey(date, offset)] ?? 0) > 0);
      }),
      quiet_companion: stats.quiet,
    };
  }

  serialise(now: number = Date.now()): BurrowState & { savedAt: number } {
    this.prune(now);
    return { ...this.state, savedAt: now };
  }

  buildBackup(now: number = Date.now()) {
    return { app: "Bunny Burrow", backupVersion: 1, exportedAt: now, data: this.serialise(now) };
  }

  static fromBackup(backup: unknown, now: number = Date.now()): BurrowTimer {
    if (!isRecord(backup) || backup["app"] !== "Bunny Burrow" || backup["backupVersion"] !== 1 || !isRecord(backup["data"])) {
      throw new Error("This is not a Bunny Burrow backup.");
    }
    if (!SUPPORTED.includes(backup["data"]["version"] as number)) {
      throw new Error("This backup version is not supported.");
    }
    const timer = new BurrowTimer(backup["data"], now);
    // A restored backup never resumes a countdown that was running on another device.
    if (timer.state.running) timer.pause(now);
    return timer;
  }
}
