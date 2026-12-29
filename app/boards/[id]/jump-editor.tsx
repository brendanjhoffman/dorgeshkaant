import { ActionForm } from "@/components/action-form";
import { darkButton, field } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { addJump, removeJump } from "../actions";
import { JumpIcon } from "./jump-icon";
import type { Jump } from "./tile-grid";

/** Where the host adds and removes chutes and ladders. */
export function JumpEditor({
  boardId,
  length,
  jumps,
}: {
  boardId: string;
  length: number;
  jumps: Jump[];
}) {
  return (
    <section className="mt-8 max-w-md space-y-3 text-white">
      <h2 className="text-xl text-yellow-300">Chutes and ladders</h2>
      <p>
        Going to a higher tile makes a ladder. Going to a lower one makes a
        chute. The tile it starts on says where to go instead of having a task.
      </p>
      <ActionForm
        // Clears the fields once one is added.
        key={jumps.length}
        action={addJump.bind(null, boardId)}
        className="flex flex-wrap items-center gap-2"
      >
        <label className="flex items-center gap-2">
          From tile
          <Input
            type="number"
            name="from"
            required
            min={2}
            max={length - 1}
            className={cn(field, "w-20")}
          />
        </label>
        <label className="flex items-center gap-2">
          to tile
          <Input
            type="number"
            name="to"
            required
            min={1}
            max={length}
            className={cn(field, "w-20")}
          />
        </label>
        <Button type="submit" variant="outline" className={darkButton}>
          Add
        </Button>
      </ActionForm>
      <ul className="space-y-1">
        {jumps.map(({ id, from_position, to_position }) => {
          const ladder = to_position > from_position;
          const name = `${ladder ? "Ladder" : "Chute"} from ${from_position + 1} to ${to_position + 1}`;
          return (
            <li key={id} className="flex justify-between gap-2">
              <span className="flex items-center gap-2">
                <JumpIcon ladder={ladder} />
                {name}
              </span>
              <ActionForm action={removeJump.bind(null, boardId, id)}>
                <button
                  aria-label={`Remove ${name.toLowerCase()}`}
                  className="text-sm text-zinc-400 underline hover:text-white"
                >
                  Remove
                </button>
              </ActionForm>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
