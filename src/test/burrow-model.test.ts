import { describe, expect, it } from "vitest";

import { BUILTIN_PRESETS, BurrowTimer, DAY } from "@/lib/burrow/model";

const MIN = 60000;
const T0 = new Date(2026, 5, 10, 10, 0, 0).getTime();

describe("Bunny Burrow timer", () => {
  it("earns one bunny when a focus session finishes and moves into a short break", () => {
    const timer = new BurrowTimer();
    timer.start(T0);
    expect(timer.advance(T0 + 24 * MIN)).toEqual([]);
    const events = timer.advance(T0 + 25 * MIN);
    expect(events).toEqual([{ type: "focus-complete", at: T0 + 25 * MIN, longBreak: false }]);
    expect(timer.state.earned).toHaveLength(1);
    expect(timer.state.mode).toBe("break");
    expect(timer.state.remaining).toBe(5 * MIN);
  });

  it("does not earn a bunny for a session that is paused or stopped early", () => {
    const timer = new BurrowTimer();
    timer.start(T0);
    timer.pause(T0 + 10 * MIN);
    expect(timer.state.remaining).toBe(15 * MIN);
    timer.advance(T0 + 60 * MIN);
    expect(timer.state.earned).toHaveLength(0);
    timer.start(T0 + 60 * MIN);
    timer.advance(T0 + 61 * MIN);
    timer.stop();
    expect(timer.state.earned).toHaveLength(0);
    expect(timer.state.remaining).toBe(25 * MIN);
  });

  it("gives the long break after the last session of the cycle", () => {
    const timer = new BurrowTimer();
    let now = T0;
    for (let session = 1; session <= 4; session++) {
      timer.start(now);
      now += 25 * MIN;
      const events = timer.advance(now);
      expect(events[0]).toMatchObject({ type: "focus-complete", longBreak: session === 4 });
      now += (session === 4 ? 15 : 5) * MIN;
      timer.advance(now);
      expect(timer.state.mode).toBe("focus");
      expect(timer.state.running).toBe(false);
    }
    expect(timer.state.cycleProgress).toBe(0);
    expect(timer.state.earnedTotal).toBe(4);
  });

  it("catches up after the app was closed without earning duplicate bunnies", () => {
    const timer = new BurrowTimer();
    timer.start(T0);
    const restored = new BurrowTimer(timer.serialise(T0 + MIN), T0 + 3 * 60 * MIN);
    const events = restored.advance(T0 + 3 * 60 * MIN);
    expect(events.map((event) => event.type)).toEqual(["focus-complete", "break-complete"]);
    expect(restored.state.earned).toHaveLength(1);
    expect(restored.advance(T0 + 4 * 60 * MIN)).toEqual([]);
    expect(restored.state.earned).toHaveLength(1);
  });

  it("waits for the user before a break when breaks do not start on their own", () => {
    const timer = new BurrowTimer();
    timer.state.autoStartBreaks = false;
    timer.start(T0);
    timer.advance(T0 + 25 * MIN);
    expect(timer.state.mode).toBe("break");
    expect(timer.state.running).toBe(false);
    expect(timer.state.remaining).toBe(5 * MIN);
  });

  it("keeps bunnies and session details for 24 hours, then only the totals", () => {
    const timer = new BurrowTimer();
    timer.addTask("Write report", "t1");
    timer.start(T0);
    timer.advance(T0 + 30 * MIN);
    timer.prune(T0 + 25 * MIN + DAY - 1);
    expect(timer.state.earned).toHaveLength(1);
    expect(timer.state.history[0]?.task).toBe("Write report");
    timer.prune(T0 + 25 * MIN + DAY);
    expect(timer.state.earned).toHaveLength(0);
    expect(timer.state.history).toHaveLength(0);
    const stats = timer.stats(T0 + 2 * DAY);
    expect(stats.totalSessions).toBe(1);
    expect(stats.totalMinutes).toBe(25);
    expect(timer.achievements(T0 + 2 * DAY)["first_hop"]).toBe(true);
  });

  it("counts finished sessions against the selected task and today's totals", () => {
    const timer = new BurrowTimer();
    timer.addTask("Study", "a");
    timer.start(T0);
    timer.advance(T0 + 31 * MIN);
    expect(timer.state.tasks[0]?.sessions).toBe(1);
    const stats = timer.stats(T0 + 31 * MIN);
    expect(stats.todaySessions).toBe(1);
    expect(stats.todayMinutes).toBe(25);
    expect(stats.streak).toBe(1);
  });

  it("applies presets only while no session is in progress", () => {
    const timer = new BurrowTimer();
    expect(timer.applyPreset(BUILTIN_PRESETS["deep"])).toBe(true);
    expect(timer.state.remaining).toBe(50 * MIN);
    expect(timer.state.cycleLength).toBe(3);
    timer.start(T0);
    expect(timer.applyPreset(BUILTIN_PRESETS["study"])).toBe(false);
    expect(timer.state.focusMinutes).toBe(50);
  });

  it("restores a backup from the earlier Bunny Burrow, mapping its sounds and bells", () => {
    const backup = {
      app: "Bunny Burrow",
      backupVersion: 1,
      exportedAt: T0,
      data: {
        version: 7,
        focusMinutes: 45,
        breakMinutes: 10,
        ambience: "fire",
        activeAmbience: "fire",
        favourites: ["fire", "lofi_petal"],
        bell: "bell_harbour",
        task: "Old task",
        chosen: 3,
        history: [{ at: T0 - MIN, minutes: 45, task: "Old task", bunny: 3, sound: "jazz_piano_ballad" }],
        progress: { days: { "2026-06-01": { sessions: 2, minutes: 50 } }, bunnies: [2], sounds: { rain: 2 } },
      },
    };
    const timer = BurrowTimer.fromBackup(backup, T0);
    expect(timer.state.focusMinutes).toBe(45);
    expect(timer.state.sound).toBe("nature_fireside");
    expect(timer.state.favourites).toEqual(["nature_fireside", "lofi_petal_study"]);
    expect(timer.state.bell).toBe("bell_temple");
    expect(timer.state.history[0]?.sound).toBe("piano_morning");
    expect(timer.activeTask()?.title).toBe("Old task");
    expect(timer.stats(T0).totalSessions).toBe(3);
    expect(() => BurrowTimer.fromBackup({ app: "Other" }, T0)).toThrow();
  });
});
