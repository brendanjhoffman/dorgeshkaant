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
import { JumpLines } from "./jump-lines";

type Tile = { position: number; title: string; description: string };
export type Jump = { id: string; from_position: number; to_position: number };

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
  const openJump = open === null ? null : jumpFrom(open);

  function jumpFrom(position: number) {
    const to = jumps.find((j) => j.from_position === position)?.to_position;
    if (to === undefined) return null;
    const ladder = to > position;
    return {
      ladder,
      text: `${ladder ? "Ladder up" : "Chute down"} to ${to + 1}`,
    };
  }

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
          className="relative grid"
          // As wide as its tiles, so the lines over it still meet them when it
          // scrolls.
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            minWidth: `${columns * (isPath ? 4.5 : 3.75)}rem`,
          }}
        >
          {tiles.map(({ position, title }) => {
            const place = isPath ? placeOnPath(position, tiles.length) : null;
            const jump = jumpFrom(position);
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
                <button
                  onClick={() => setOpen(position)}
                  className={cn(
                    // See-through and in front, so chutes pass behind the text.
                    "relative z-10 flex size-full flex-col items-center justify-center overflow-hidden rounded-md border border-zinc-600 p-1 text-center text-xs text-yellow-300 hover:border-yellow-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300",
                    // A path can be ten wide, so its text stays small.
                    isPath ? "sm:text-sm" : "sm:text-base",
                    isPath && mark && "border-yellow-300"
                  )}
                >
                  {isPath && (
                    <span className="flex w-full shrink-0 justify-between text-left text-xs leading-none text-zinc-300">
                      {position + 1}
                      {mark && ` ${mark}`}
                      {jump && (
                        <>
                          <span className="sr-only"> {jump.text}</span>
                          {/* Twice the size where tiles are big enough, without pushing the title down. */}
                          <JumpIcon
                            ladder={jump.ladder}
                            className={cn(
                              columns <= 8 && "lg:-mb-[18px] lg:size-[30px]"
                            )}
                          />
                        </>
                      )}
                    </span>
                  )}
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
              </div>
            );
          })}
          {isPath && <JumpLines jumps={jumps} length={tiles.length} />}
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
              {openJump && (
                <p className="flex items-center gap-2 text-zinc-300">
                  <JumpIcon ladder={openJump.ladder} />
                  {openJump.text}
                </p>
              )}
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
