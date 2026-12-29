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
import { pathColumns, placeOnPath } from "@/lib/path";
import { cn } from "@/lib/utils";
import { saveTile } from "../actions";
import { JumpIcon } from "./jump-icon";

type Tile = { position: number; title: string; description: string };
export type Jump = { id: string; from_position: number; to_position: number };

const tileBox =
  "flex size-full flex-col items-center justify-center overflow-hidden rounded-md border border-zinc-600 p-1 text-center text-xs text-yellow-300";

function TileNumber({
  position,
  mark,
}: {
  position: number;
  mark?: string | null;
}) {
  return (
    <span className="w-full shrink-0 text-left text-xs leading-none text-zinc-300">
      {position + 1}
      {mark && ` ${mark}`}
    </span>
  );
}

export function TileGrid({
  boardId,
  width,
  tiles,
  jumps,
  editable,
}: {
  boardId: string;
  /** Null for a chutes-and-ladders path, which lays itself out. */
  width: number | null;
  tiles: Tile[];
  jumps: Jump[];
  editable: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const tile = tiles.find(({ position }) => position === open);
  const isPath = width === null;
  const columns = width ?? pathColumns(tiles.length);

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
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            minWidth: `${columns * (isPath ? 4.5 : 3.75)}rem`,
          }}
        >
          {tiles.map(({ position, title }) => {
            const place = isPath ? placeOnPath(position, tiles.length) : null;
            const jump = jumps.find((j) => j.from_position === position);
            const mark =
              position === 0
                ? "Start"
                : position === tiles.length - 1
                  ? "Finish"
                  : null;
            return (
              <div
                key={position}
                className="aspect-square min-w-0 rounded-[10px] bg-zinc-900 bg-clip-content p-[3px] sm:p-1"
                style={
                  place
                    ? { gridColumn: place.column + 1, gridRow: place.row + 1 }
                    : undefined
                }
              >
                {jump ? (
                  // A tile that moves a team has no task, so nothing to open.
                  <div className={cn(tileBox, "sm:text-sm")}>
                    <TileNumber position={position} />
                    <span className="my-auto flex flex-col items-center gap-1">
                      <JumpIcon
                        ladder={jump.to_position > position}
                        className="size-[30px]"
                      />
                      Go to {jump.to_position + 1}
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={() => setOpen(position)}
                    className={cn(
                      tileBox,
                      "hover:border-yellow-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300",
                      // A path can be ten wide, so its text stays small.
                      isPath ? "sm:text-sm" : "sm:text-base",
                      isPath && mark && "border-yellow-300"
                    )}
                  >
                    {isPath && <TileNumber position={position} mark={mark} />}
                    <span className="my-auto line-clamp-3 min-w-0 max-w-full break-words">
                      {title || (
                        <span className="text-zinc-400">
                          {editable
                            ? "Add tile"
                            : !isPath && `Tile ${position + 1}`}
                        </span>
                      )}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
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
