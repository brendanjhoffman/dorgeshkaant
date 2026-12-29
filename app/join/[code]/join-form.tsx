"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { field, goldButton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

/** What the get_invite database function returns. */
export type Invite = {
  board_id: string;
  board_name: string;
  teams_locked: boolean;
  teams: { id: string; name: string; players: number }[];
};

export function JoinForm({
  code,
  teams,
}: {
  code: string;
  teams: Invite["teams"];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function join(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const problem = await send(String(form.get("rsn")), String(form.get("team")));
    if (problem) {
      setError(problem);
      setBusy(false);
    }
  }

  async function send(rsn: string, team: string) {
    const supabase = createClient();
    // Runs in the browser, not on our server: Supabase limits anonymous
    // sign-ins per IP address, and the server's would be shared by everyone.
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) {
        return error.status === 429
          ? "Too many people joined from your network just now. Try again in an hour, or use mobile data."
          : "Couldn't join. Please try again.";
      }
    }
    const { data: boardId, error } = await supabase.rpc("join_board", {
      invite_code: code,
      player_name: rsn,
      team,
    });
    if (error) {
      return error.code === "P0001"
        ? error.message
        : "Couldn't join. Please try again.";
    }
    router.push(`/boards/${boardId}`);
  }

  return (
    <form onSubmit={join}>
      <fieldset disabled={busy} className="space-y-6 text-white">
        <label className="block space-y-1">
          <span>RuneScape name</span>
          <Input
            name="rsn"
            required
            maxLength={12}
            autoComplete="off"
            className={field}
          />
        </label>
        <fieldset>
          <legend className="mb-1">Team</legend>
          <div className="divide-y divide-zinc-700 border-y border-zinc-700">
            {teams.map((team) => (
              <label
                key={team.id}
                className="flex cursor-pointer items-center gap-3 py-3 has-checked:text-yellow-300"
              >
                <input
                  type="radio"
                  name="team"
                  value={team.id}
                  required
                  className="size-4 accent-yellow-300"
                />
                <span className="min-w-0 flex-1 break-words">{team.name}</span>
                <span className="text-zinc-400">
                  {team.players} {team.players === 1 ? "player" : "players"}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" size="lg" className={goldButton}>
          {busy ? "Joining..." : "Join board"}
        </Button>
        <p className="text-sm text-zinc-400">
          No account needed. This browser remembers you, so come back on the
          same one.
        </p>
      </fieldset>
      {error && (
        <p role="alert" className="mt-4 text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
