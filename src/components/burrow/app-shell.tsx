import { Link } from "@tanstack/react-router";
import { Moon, Palette, Sun, Volume2 } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { actions, useBurrow } from "@/lib/burrow/store";

import { Bunny } from "./bunny";

const NAV = [
  { to: "/", label: "Focus" },
  { to: "/progress", label: "Progress" },
  { to: "/burrow", label: "Burrow" },
  { to: "/settings", label: "Settings" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { ui, audioBlocked, state } = useBurrow();

  useEffect(() => {
    actions.hydrate();
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (target?.closest("input, textarea, select, [role='dialog'], [role='listbox'], [contenteditable]")) return;
      const key = event.key.toLowerCase();
      if (key === " ") {
        // Space on a focused control should press that control, not the timer.
        if (target?.closest("button, a, [role='slider'], [role='switch'], [role='tab'], [role='combobox']")) return;
        event.preventDefault();
        actions.toggle();
      } else if (key === "r") actions.stop();
      else if (key === "s") actions.skipBreak();
      else if (key === "f") actions.toggleFocusView();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen">
      {ui.focusView ? null : (
        <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center overflow-hidden rounded-full bg-glow">
                <Bunny index={0} eager className="mt-1.5 h-8 w-auto" />
              </span>
              <span className="font-display text-xl font-medium tracking-tight">Bunny Burrow</span>
            </Link>
            <nav aria-label="Main" className="order-3 flex w-full gap-1 sm:order-none sm:ml-auto sm:w-auto">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: true }}
                  className="flex-1 rounded-full px-3.5 py-1.5 text-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:flex-none data-[status=active]:bg-secondary data-[status=active]:text-secondary-foreground"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <Link
              to="/settings"
              aria-label="Colour schemes"
              title="Colour schemes"
              className="ml-auto grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:ml-0"
            >
              <Palette className="size-4" />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label={ui.dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => actions.setUi({ dark: !ui.dark })}
            >
              {ui.dark ? <Sun /> : <Moon />}
            </Button>
          </div>
        </header>
      )}
      {audioBlocked && state.running ? (
        <div className="mx-auto mt-4 flex max-w-6xl justify-center px-4">
          <Button variant="secondary" className="rounded-full" onClick={() => actions.resumeSound()}>
            <Volume2 /> Tap to resume sound
          </Button>
        </div>
      ) : null}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">{children}</main>
      <Toaster position="top-center" theme={ui.dark ? "dark" : "light"} />
    </div>
  );
}
