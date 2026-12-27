import { createFileRoute } from "@tanstack/react-router";
import { Check, Download, Play, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/burrow/bunny";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ACCENTS } from "@/lib/burrow/catalog";
import { BUILTIN_PRESETS, type Preset } from "@/lib/burrow/model";
import { actions, useBurrow } from "@/lib/burrow/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Bunny Burrow" },
      { name: "description", content: "Set your focus rhythm, sounds, colours, alerts and backups in Bunny Burrow." },
      { property: "og:title", content: "Settings — Bunny Burrow" },
      { property: "og:description", content: "Set your focus rhythm, sounds, colours, alerts and backups in Bunny Burrow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function NumberField({
  label,
  value,
  min,
  max,
  unit,
  disabled,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  disabled?: boolean;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const id = `field-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div>
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <div className="mt-1.5 flex items-center gap-2">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          disabled={disabled}
          value={draft}
          className="h-10 rounded-xl"
          onChange={(event) => {
            setDraft(event.target.value);
            const next = Number(event.target.value);
            if (Number.isInteger(next) && next >= min && next <= max) onCommit(next);
          }}
          onBlur={() => setDraft(String(value))}
        />
        <span className="shrink-0 text-xs text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}

function Toggle({
  label,
  note,
  checked,
  onChange,
}: {
  label: string;
  note?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = `toggle-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
      <div className="min-w-0">
        <Label htmlFor={id} className="text-sm font-medium">
          {label}
        </Label>
        {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Panel>
      <h2 className="text-xl font-medium">{title}</h2>
      {note ? <p className="mt-1 text-sm text-muted-foreground">{note}</p> : null}
      <div className="mt-4">{children}</div>
    </Panel>
  );
}

const samePreset = (preset: Preset, s: { focusMinutes: number; breakMinutes: number; longBreakMinutes: number; cycleLength: number }) =>
  preset.focus === s.focusMinutes && preset.break === s.breakMinutes && preset.longBreak === s.longBreakMinutes && preset.cycle === s.cycleLength;

function SettingsPage() {
  const { state, ui } = useBurrow();
  const [presetName, setPresetName] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const locked = state.started;

  const builtin = Object.entries(BUILTIN_PRESETS);
  const currentKey =
    builtin.find(([, preset]) => samePreset(preset, state))?.[0] ??
    state.customPresets.map((preset, index) => [`custom-${index}`, preset] as const).find(([, preset]) => samePreset(preset, state))?.[0] ??
    "";
  const pick = (key: string) => {
    const preset = key.startsWith("custom-") ? state.customPresets[Number(key.slice(7))] : BUILTIN_PRESETS[key];
    actions.update((model) => void model.applyPreset(preset));
  };
  const setDuration = (patch: Partial<Preset>) => actions.update((model) => void model.applyPreset(patch));

  const exportBackup = () => {
    const url = URL.createObjectURL(new Blob([actions.exportBackup()], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `bunny-burrow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      actions.importBackup(await file.text());
      toast.success("Backup restored");
    } catch (error) {
      toast.error(error instanceof Error && error.message.includes("Bunny Burrow") ? error.message : "That file could not be read as a Bunny Burrow backup.");
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  return (
    <div>
      <PageHeader eyebrow="Settings" title="Make it yours" />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Section
          title="Focus rhythm"
          note={locked ? "Timings are locked while a session is in progress." : "Pick a preset or set your own timings."}
        >
          <Label className="text-xs text-muted-foreground">Preset</Label>
          <Select value={currentKey} onValueChange={pick} disabled={locked}>
            <SelectTrigger className="mt-1.5 h-10 rounded-xl" aria-label="Preset">
              <SelectValue placeholder="Custom timings" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Built in</SelectLabel>
                {builtin.map(([key, preset]) => (
                  <SelectItem key={key} value={key}>
                    {preset.name} · {preset.focus} / {preset.break} min
                  </SelectItem>
                ))}
              </SelectGroup>
              {state.customPresets.length > 0 ? (
                <SelectGroup>
                  <SelectLabel>Your presets</SelectLabel>
                  {state.customPresets.map((preset, index) => (
                    <SelectItem key={preset.name} value={`custom-${index}`}>
                      {preset.name} · {preset.focus} / {preset.break} min
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : null}
            </SelectContent>
          </Select>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <NumberField label="Focus" unit="min" min={1} max={120} value={state.focusMinutes} disabled={locked} onCommit={(focus) => setDuration({ focus })} />
            <NumberField label="Short break" unit="min" min={1} max={60} value={state.breakMinutes} disabled={locked} onCommit={(value) => setDuration({ break: value })} />
            <NumberField label="Long break" unit="min" min={1} max={60} value={state.longBreakMinutes} disabled={locked} onCommit={(longBreak) => setDuration({ longBreak })} />
            <NumberField label="Long break after" unit="sessions" min={2} max={8} value={state.cycleLength} disabled={locked} onCommit={(cycle) => setDuration({ cycle })} />
          </div>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!presetName.trim()) return;
              actions.update((model) => void model.saveCustomPreset(presetName));
              toast.success(`Saved "${presetName.trim().slice(0, 24)}"`);
              setPresetName("");
            }}
          >
            <Input value={presetName} maxLength={24} onChange={(event) => setPresetName(event.target.value)} placeholder="Name these timings" aria-label="Preset name" className="h-10 rounded-xl" />
            <Button type="submit" variant="secondary" className="h-10 shrink-0 rounded-xl">
              Save preset
            </Button>
          </form>
          <div className="mt-3 divide-y border-t">
            <Toggle label="Start breaks automatically" note="The break begins as soon as focus ends." checked={state.autoStartBreaks} onChange={(autoStartBreaks) => actions.set({ autoStartBreaks })} />
            <Toggle label="Start the next focus automatically" note="Rolls straight on after each break." checked={state.autoStartFocus} onChange={(autoStartFocus) => actions.set({ autoStartFocus })} />
          </div>
          <div className="mt-3 max-w-40">
            <NumberField label="Daily goal" unit="sessions" min={1} max={20} value={state.dailyGoal} onCommit={(dailyGoal) => actions.set({ dailyGoal })} />
          </div>
        </Section>

        <div className="space-y-6">
          <Section title="Sound">
            <div className="divide-y">
              <Toggle label="Gentle fades" note="Sound eases in and out instead of cutting." checked={state.fadeAudio} onChange={(fadeAudio) => actions.set({ fadeAudio })} />
              <Toggle label="Shuffle favourites" note="Each focus session picks one of your hearted sounds." checked={state.shuffleFavourites} onChange={(shuffleFavourites) => actions.set({ shuffleFavourites })} />
              <Toggle label="Ring a bell when time is up" note="At the end of focus and break." checked={state.bellEnabled} onChange={(bellEnabled) => actions.set({ bellEnabled })} />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Label className="shrink-0 text-xs text-muted-foreground">Bell volume</Label>
              <Slider aria-label="Bell volume" value={[Math.round(state.bellVolume * 100)]} max={100} step={1} onValueChange={(value) => actions.set({ bellVolume: (value[0] ?? 0) / 100 })} />
              <Button variant="secondary" size="sm" className="shrink-0 rounded-full" onClick={() => actions.previewBell()}>
                <Play /> Test
              </Button>
            </div>
          </Section>

          <Section title="Appearance">
            <Toggle label="Dark mode" checked={ui.dark} onChange={(dark) => actions.setUi({ dark })} />
            <p className="mt-3 text-xs text-muted-foreground">Colour scheme · {ACCENTS.find((accent) => accent.id === ui.accent)?.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Nine new palettes inspired by Chabi’s profile. Each has a light and dark version, including the background and cards.</p>
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ACCENTS.map((accent) => (
                <li key={accent.id}>
                  <button
                    type="button"
                    aria-label={accent.name}
                    aria-pressed={ui.accent === accent.id}
                    title={accent.name}
                    onClick={() => actions.setUi({ accent: accent.id })}
                    className={cn(
                      "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border bg-card px-2.5 py-2 text-left text-xs font-medium transition-colors hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                      ui.accent === accent.id && "border-primary bg-secondary",
                    )}
                  >
                    <span data-accent={accent.id} className="accent-swatch grid size-6 shrink-0 place-items-center rounded-full">
                      {ui.accent === accent.id ? <Check className="size-3.5 text-swatch-foreground" /> : null}
                    </span>
                    <span className="min-w-0 break-words">{accent.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Alerts">
            <Toggle
              label="Notify me when time is up"
              note="Shown when Bunny Burrow is in the background. The countdown is always in the tab title."
              checked={state.notificationsEnabled}
              onChange={async (enabled) => {
                const problem = await actions.enableNotifications(enabled);
                if (problem) toast.error(problem);
              }}
            />
          </Section>
        </div>

        <Section title="Your data" note="Everything is stored on this device only. Export a backup before clearing browser data or moving devices.">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" className="rounded-full" onClick={exportBackup}>
              <Download /> Export backup
            </Button>
            <Button variant="secondary" className="rounded-full" onClick={() => fileInput.current?.click()}>
              <Upload /> Restore backup
            </Button>
            <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" aria-label="Backup file" onChange={(event) => void importBackup(event.target.files?.[0])} />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Backups from the earlier Bunny Burrow can be restored here too.</p>
          <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
            <Confirm label="Clear burrow" title="Clear your burrow?" note="The bunnies currently in your burrow are removed. Your sessions and totals stay." onConfirm={() => actions.update((model) => model.clearBurrow())} />
            <Confirm label="Clear recent sessions" title="Clear recent sessions?" note="Task names and times of recent sessions are removed. Your totals and streak stay." onConfirm={() => actions.update((model) => model.clearHistory())} />
          </div>
        </Section>

        <Section title="Keyboard shortcuts">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 text-sm">
            {[
              ["Space", "Start, pause or continue"],
              ["R", "Reset the timer"],
              ["S", "Skip the break"],
              ["F", "Focus view on or off"],
            ].map(([key, note]) => (
              <div key={key} className="contents">
                <dt>
                  <kbd className="rounded-lg border bg-muted px-2 py-1 font-sans text-xs font-semibold">{key}</kbd>
                </dt>
                <dd className="text-muted-foreground">{note}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </div>
  );
}

function Confirm({ label, title, note, onConfirm }: { label: string; title: string; note: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="rounded-full">
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{note}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{label}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
