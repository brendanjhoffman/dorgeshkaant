"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { field, goldButton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { createBoard } from "./actions";

const kinds = [
  {
    value: "bingo",
    name: "Bingo",
    about: "A grid of tiles, in any shape you like.",
  },
  {
    value: "chutes",
    name: "Chutes and Ladders",
    about: "A race along a path, with dice rolls.",
  },
];

export function CreateBoardForm() {
  const [kind, setKind] = useState("bingo");
  return (
    <ActionForm action={createBoard} className="space-y-4 text-white">
      <label className="block space-y-1">
        <span>Name</span>
        <Input name="name" required maxLength={60} className={field} />
      </label>

      <fieldset>
        <legend className="mb-1">Type</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {kinds.map(({ value, name, about }) => (
            <label
              key={value}
              className="flex cursor-pointer gap-3 rounded-md border border-zinc-600 bg-zinc-900 p-3 has-checked:border-yellow-300 has-focus-visible:outline-2 has-focus-visible:outline-yellow-300"
            >
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
                className="mt-1 size-4 shrink-0 accent-yellow-300"
              />
              <span>
                <span className="block text-yellow-300">{name}</span>
                <span className="block text-sm text-zinc-300">{about}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === "bingo" ? (
        <div className="flex gap-4">
          <NumberField name="width" label="Width" min={2} max={10} initial={5} />
          <NumberField
            name="height"
            label="Height"
            min={2}
            max={10}
            initial={5}
          />
        </div>
      ) : (
        <NumberField
          name="length"
          label="Tiles from start to finish"
          min={10}
          max={100}
          initial={50}
        />
      )}

      <label className="block space-y-1">
        <span>Teams, one per line</span>
        <textarea
          name="teams"
          required
          rows={4}
          defaultValue={"Team 1\nTeam 2"}
          className={cn(field, "block w-full rounded-md border px-3 py-2")}
        />
      </label>
      <p className="text-sm text-zinc-400">
        The type and size can&apos;t be changed later.
      </p>
      <Button type="submit" className={goldButton}>
        Make board
      </Button>
    </ActionForm>
  );
}

function NumberField({
  name,
  label,
  min,
  max,
  initial,
}: {
  name: string;
  label: string;
  min: number;
  max: number;
  initial: number;
}) {
  return (
    <label className="block space-y-1">
      <span>
        {label}{" "}
        <span className="text-zinc-400">
          ({min} to {max})
        </span>
      </span>
      <Input
        type="number"
        name={name}
        required
        min={min}
        max={max}
        defaultValue={initial}
        className={cn(field, "w-28")}
      />
    </label>
  );
}
