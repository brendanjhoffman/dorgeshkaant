import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { ActionForm } from "@/components/action-form";
import { darkButton, field, NotConnected, Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabaseReady } from "@/lib/supabase/config";
import { createClient, getVisitor } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import {
  addTeam,
  deleteBoard,
  deleteTeam,
  removePlayer,
  renameBoard,
  renameTeam,
  replaceInvite,
  setTeamsLocked,
  switchTeam,
} from "../actions";
import { InviteLink } from "./invite-link";
import { JumpEditor } from "./jump-editor";
import { TileGrid } from "./tile-grid";

export const metadata: Metadata = { title: "Board | Dorgeshkaant" };

export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!supabaseReady) return <NotConnected />;
  const { id } = await params;
  const supabase = await createClient();
  const visitor = await getVisitor(supabase);

  const { data: board, error } = visitor
    ? await supabase
        .from("boards")
        .select(
          "*, tiles(position, title, description), jumps(id, from_position, to_position), teams(id, name, created_at), players(id, rsn, team_id, user_id), invites(code)"
        )
        .eq("id", id)
        .order("position", { referencedTable: "tiles" })
        .order("from_position", { referencedTable: "jumps" })
        .order("created_at", { referencedTable: "teams" })
        .order("name", { referencedTable: "teams" })
        .order("joined_at", { referencedTable: "players" })
        .maybeSingle()
    : { data: null, error: null };
  // 22P02: the address doesn't hold a valid id.
  if (error && error.code !== "22P02") throw error;

  if (!visitor || !board) {
    return (
      <Page title="You're not on this board">
        <div className="space-y-4 text-white">
          <p>
            Playing? Open the invite link from your host. You&apos;ll need it
            again if you changed device or cleared your browser.
          </p>
          <p>
            Hosting?{" "}
            <Link href={`/login?next=/boards/${id}`} className="underline">
              Sign in
            </Link>
          </p>
        </div>
      </Page>
    );
  }

  const isHost = board.host_id === visitor.id;
  const me = board.players.find((player) => player.user_id === visitor.id);
  const { teams, players, tiles, jumps, invites } = board;

  return (
    <Page title={board.name} className="max-w-5xl">
      {isHost && invites && (
        <section className="mb-8 space-y-3">
          <h2 className="text-xl text-yellow-300">Invite your clan</h2>
          <InviteLink url={`${await siteUrl()}/join/${invites.code}`} />
          <ActionForm
            action={replaceInvite.bind(null, id)}
            confirm="Replace the link? The old one will stop working. Players already on the board stay."
          >
            <button className="text-sm text-zinc-400 underline hover:text-white">
              Replace this link
            </button>
          </ActionForm>
        </section>
      )}

      <TileGrid
        boardId={id}
        width={board.width}
        tiles={tiles}
        jumps={jumps}
        editable={isHost}
      />
      {isHost && board.kind === "chutes" && (
        <JumpEditor boardId={id} length={tiles.length} jumps={jumps} />
      )}

      <section className="mt-10">
        <h2 className="text-xl text-yellow-300">Teams</h2>
        {me && !board.teams_locked && teams.length > 1 && (
          <ActionForm
            action={switchTeam.bind(null, id)}
            className="mt-3 flex flex-wrap items-center gap-2 text-white"
          >
            <label className="flex items-center gap-2">
              Your team
              <select
                key={me.team_id}
                name="team"
                defaultValue={me.team_id}
                className={cn(field, "h-9 rounded-md border px-3")}
              >
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" variant="outline" className={darkButton}>
              Switch
            </Button>
          </ActionForm>
        )}
        {board.teams_locked && (
          <p className="mt-2 text-white">
            Teams are locked. Nobody can join or switch.
          </p>
        )}

        <div className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => {
            const members = players.filter((p) => p.team_id === team.id);
            return (
              <div key={team.id} className="min-w-0">
                {isHost ? (
                  <ActionForm
                    action={renameTeam.bind(null, id, team.id)}
                    className="flex gap-2"
                  >
                    <Input
                      key={team.name}
                      name="name"
                      aria-label="Team name"
                      required
                      maxLength={30}
                      defaultValue={team.name}
                      className={field}
                    />
                    <Button
                      type="submit"
                      variant="outline"
                      className={darkButton}
                    >
                      Rename
                    </Button>
                  </ActionForm>
                ) : (
                  <h3 className="break-words text-lg text-yellow-300">
                    {team.name}
                  </h3>
                )}
                <ul className="mt-2 space-y-1 text-white">
                  {members.map((player) => (
                    <li key={player.id} className="flex justify-between gap-2">
                      <span>
                        {player.rsn}
                        {player.id === me?.id && (
                          <span className="text-zinc-400"> (you)</span>
                        )}
                      </span>
                      {isHost && (
                        <ActionForm
                          action={removePlayer.bind(null, id, player.id)}
                          confirm={`Remove ${player.rsn}? They can rejoin with the link unless you replace it.`}
                        >
                          <button
                            aria-label={`Remove ${player.rsn}`}
                            className="text-sm text-zinc-400 underline hover:text-white"
                          >
                            Remove
                          </button>
                        </ActionForm>
                      )}
                    </li>
                  ))}
                  {members.length === 0 && (
                    <li className="text-zinc-400">No players yet</li>
                  )}
                </ul>
                {isHost && members.length === 0 && teams.length > 1 && (
                  <ActionForm action={deleteTeam.bind(null, id, team.id)}>
                    <button
                      aria-label={`Delete ${team.name}`}
                      className="mt-1 text-sm text-zinc-400 underline hover:text-white"
                    >
                      Delete team
                    </button>
                  </ActionForm>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {isHost && (
        <section className="mt-10 max-w-md space-y-4">
          {teams.length < 12 && (
            <ActionForm
              key={teams.length}
              action={addTeam.bind(null, id)}
              className="flex gap-2"
            >
              <Input
                name="name"
                aria-label="New team name"
                placeholder="New team"
                required
                maxLength={30}
                className={field}
              />
              <Button type="submit" variant="outline" className={darkButton}>
                Add team
              </Button>
            </ActionForm>
          )}
          <ActionForm
            action={setTeamsLocked.bind(null, id, !board.teams_locked)}
          >
            <Button type="submit" variant="outline" className={darkButton}>
              {board.teams_locked ? "Unlock teams" : "Lock teams"}
            </Button>
          </ActionForm>

          <h2 className="pt-6 text-xl text-yellow-300">Board settings</h2>
          <ActionForm
            action={renameBoard.bind(null, id)}
            className="flex gap-2"
          >
            <Input
              key={board.name}
              name="name"
              aria-label="Board name"
              required
              maxLength={60}
              defaultValue={board.name}
              className={field}
            />
            <Button type="submit" variant="outline" className={darkButton}>
              Rename
            </Button>
          </ActionForm>
          <ActionForm
            action={deleteBoard.bind(null, id)}
            confirm={`Delete ${board.name}, with its teams and players? This can't be undone.`}
          >
            <button className="text-red-400 underline hover:text-red-300">
              Delete board
            </button>
          </ActionForm>
        </section>
      )}

      {/* Jagex requires this wording wherever its icons are shown. */}
      {board.kind === "chutes" && (
        <p className="mt-10 text-sm text-zinc-400">
          Created using intellectual property belonging to Jagex Limited under
          the terms of Jagex&apos;s{" "}
          <a
            href="https://legal.jagex.com/docs/policies/fan-content-policy"
            className="underline hover:text-white"
          >
            Fan Content Policy
          </a>
          . This content is not endorsed by or affiliated with Jagex.
        </p>
      )}
    </Page>
  );
}

async function siteUrl() {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "";
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
  return `${local ? "http" : "https"}://${host}`;
}
