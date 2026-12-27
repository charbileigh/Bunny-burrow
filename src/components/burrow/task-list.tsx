import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { actions, useBurrow } from "@/lib/burrow/store";
import { cn } from "@/lib/utils";

export function TaskList() {
  const { state } = useBurrow();
  const [title, setTitle] = useState("");
  const add = () => {
    if (!title.trim()) return;
    const id = `t${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
    actions.update((model) => void model.addTask(title, id));
    setTitle("");
  };
  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <Input
          value={title}
          maxLength={100}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="What will you focus on?"
          aria-label="New task"
          className="h-10 rounded-full px-4"
        />
        <Button type="submit" size="icon-lg" className="shrink-0 rounded-full" aria-label="Add task">
          <Plus />
        </Button>
      </form>
      {state.tasks.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">One clear task at a time. Add the first one above.</p>
      ) : (
        <ul className="mt-3 space-y-1">
          {state.tasks.map((task) => {
            const active = task.id === state.activeTaskId;
            return (
              <li
                key={task.id}
                className={cn(
                  "group flex items-center gap-3 rounded-2xl border border-transparent px-3 py-2",
                  active ? "border-primary/30 bg-secondary" : "hover:bg-muted",
                )}
              >
                <Checkbox
                  checked={task.done}
                  onCheckedChange={() => actions.update((model) => model.toggleTask(task.id))}
                  aria-label={task.done ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
                  className="rounded-full"
                />
                <button
                  type="button"
                  disabled={task.done}
                  aria-pressed={active}
                  onClick={() => actions.set({ activeTaskId: task.id })}
                  className={cn(
                    "min-w-0 flex-1 cursor-pointer truncate text-left text-sm font-medium disabled:cursor-default",
                    task.done && "text-muted-foreground line-through",
                  )}
                >
                  {task.title}
                </button>
                {task.sessions > 0 ? (
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground" title="Focus sessions completed">
                    {task.sessions} {task.sessions === 1 ? "session" : "sessions"}
                  </span>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 rounded-full text-muted-foreground"
                  aria-label={`Delete ${task.title}`}
                  onClick={() => actions.update((model) => model.removeTask(task.id))}
                >
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
