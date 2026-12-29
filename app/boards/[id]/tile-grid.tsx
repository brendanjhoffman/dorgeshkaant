"use client";

import { useState } from "react";
import {
  ActionForm,
  type ActionState,
} from "@/components/action-form";
import { field, goldButton } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { saveTile } from "../actions";

type Tile = { position: number; title: string; description: string };

export function TileGrid({
  boardId,
  size,
  tiles,
  editable,
}: {
  boardId: string;
  size: number;
  tiles: Tile[];
  editable: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const tile = tiles.find(({ position }) => position === open);

  async function save(state: ActionState, form: FormData) {
    const next = await saveTile(boardId, open!, state, form);
    if (!next.error) setOpen(null);
    return next;
  }

  return (
    <>
      {/* Wide boards scroll sideways on a phone instead of shrinking. */}
      <div className="overflow-x-auto">
        <div
          className="grid gap-1.5 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(3.75rem, 1fr))` }}
        >
          {tiles.map(({ position, title }) => (
            <button
              key={position}
              onClick={() => setOpen(position)}
              className="flex aspect-square items-center justify-center overflow-hidden rounded-md border border-zinc-600 bg-zinc-900 p-1 text-center text-xs text-yellow-300 hover:border-yellow-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300 sm:text-base"
            >
              <span className="line-clamp-4 min-w-0 break-words">
                {title || (
                  <span className="text-zinc-400">
                    {editable ? "Add tile" : `Tile ${position + 1}`}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      </div>

      <Dialog open={!!tile} onOpenChange={() => setOpen(null)}>
        {tile && (
          <DialogContent className="border-2 border-yellow-300 bg-zinc-900 text-white">
            <DialogHeader>
              <DialogTitle className="break-words pr-4 text-xl text-yellow-300">
                {tile.title || `Tile ${tile.position + 1}`}
              </DialogTitle>
              <DialogDescription
                className={cn(
                  "whitespace-pre-line break-words text-base text-white",
                  editable && "sr-only"
                )}
              >
                {editable
                  ? "Edit what this tile asks for."
                  : tile.description || "The host hasn't added details yet."}
              </DialogDescription>
            </DialogHeader>
            {editable && (
              <ActionForm action={save} className="space-y-4">
                <label className="block space-y-1">
                  <span>Title</span>
                  <Input
                    name="title"
                    maxLength={60}
                    defaultValue={tile.title}
                    className={field}
                  />
                </label>
                <label className="block space-y-1">
                  <span>What to do</span>
                  <textarea
                    name="description"
                    rows={4}
                    maxLength={500}
                    defaultValue={tile.description}
                    className={cn(
                      field,
                      "block w-full rounded-md border px-3 py-2"
                    )}
                  />
                </label>
                <Button type="submit" className={goldButton}>
                  Save tile
                </Button>
              </ActionForm>
            )}
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
