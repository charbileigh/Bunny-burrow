import { Bell, Check, Heart, Pause, Play, VolumeX } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BELLS, SOUNDS, SOUND_GROUPS } from "@/lib/burrow/catalog";
import type { SoundId } from "@/lib/burrow/model";
import { actions, useBurrow } from "@/lib/burrow/store";
import { cn } from "@/lib/utils";

function Row({
  selected,
  onSelect,
  name,
  note,
  before,
  after,
}: {
  selected: boolean;
  onSelect: () => void;
  name: string;
  note: string;
  before?: ReactNode;
  after?: ReactNode;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-2 rounded-2xl border border-transparent px-2 py-1.5 transition-colors",
        selected ? "border-primary/30 bg-secondary" : "hover:bg-muted",
      )}
    >
      {before}
      <button type="button" onClick={onSelect} aria-pressed={selected} className="min-w-0 flex-1 cursor-pointer py-1 text-left">
        <span className="block truncate text-sm font-semibold">{name}</span>
        <span className="block truncate text-xs text-muted-foreground">{note}</span>
      </button>
      {selected ? <Check className="size-4 shrink-0 text-primary" aria-label="Selected" /> : null}
      {after}
    </li>
  );
}

function SoundList({ target }: { target: "focus" | "break" }) {
  const { state, previewing } = useBurrow();
  const current: SoundId = target === "focus" ? state.sound : state.breakSound;
  return (
    <div className="space-y-5">
      <ul>
        <Row
          selected={current === "none"}
          onSelect={() => actions.setSound(target, "none")}
          name={target === "focus" ? "Quiet focus" : "Quiet break"}
          note="No sound at all"
          before={
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
              <VolumeX className="size-4" />
            </span>
          }
        />
      </ul>
      {SOUND_GROUPS.map((group) => (
        <div key={group}>
          <h3 className="eyebrow mb-1.5 px-2 font-sans">{group}</h3>
          <ul className="space-y-0.5">
            {SOUNDS.filter((item) => item.group === group).map((item) => {
              const isPreview = previewing === item.id;
              const favourite = state.favourites.includes(item.id);
              return (
                <Row
                  key={item.id}
                  selected={current === item.id}
                  onSelect={() => actions.setSound(target, item.id)}
                  name={item.name}
                  note={item.note}
                  before={
                    <Button
                      variant="secondary"
                      size="icon"
                      className="shrink-0 rounded-full"
                      aria-label={isPreview ? `Stop ${item.name} sample` : `Play a sample of ${item.name}`}
                      onClick={() => actions.preview(item.id)}
                    >
                      {isPreview ? <Pause /> : <Play />}
                    </Button>
                  }
                  after={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 rounded-full"
                      aria-pressed={favourite}
                      aria-label={favourite ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
                      onClick={() => actions.update((model) => void model.toggleFavourite(item.id))}
                    >
                      <Heart className={favourite ? "fill-primary text-primary" : "text-muted-foreground"} />
                    </Button>
                  }
                />
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function SoundSheet({ children }: { children: ReactNode }) {
  const { state } = useBurrow();
  return (
    <Sheet onOpenChange={(open) => (open ? undefined : actions.stopPreview())}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader className="p-6 pb-3 text-left">
          <SheetTitle className="font-display text-2xl font-medium">Sound library</SheetTitle>
          <SheetDescription>Tap play for a short sample, tap a name to choose it.</SheetDescription>
        </SheetHeader>
        <Tabs defaultValue="focus" className="px-4 pb-8">
          <TabsList className="mb-4 grid w-full grid-cols-3 rounded-full">
            <TabsTrigger value="focus" className="rounded-full">Focus</TabsTrigger>
            <TabsTrigger value="break" className="rounded-full">Break</TabsTrigger>
            <TabsTrigger value="bell" className="rounded-full">Ending bell</TabsTrigger>
          </TabsList>
          <TabsContent value="focus">
            <SoundList target="focus" />
          </TabsContent>
          <TabsContent value="break">
            <SoundList target="break" />
          </TabsContent>
          <TabsContent value="bell">
            <ul className="space-y-0.5">
              {BELLS.map((bell) => (
                <Row
                  key={bell.id}
                  selected={state.bell === bell.id}
                  onSelect={() => actions.setBell(bell.id)}
                  name={bell.name}
                  note={bell.note}
                  before={
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
                      <Bell className="size-4" />
                    </span>
                  }
                />
              ))}
            </ul>
            <p className="mt-3 px-2 text-xs text-muted-foreground">Choosing a bell plays it once so you can hear it.</p>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
