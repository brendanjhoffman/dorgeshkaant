// Checks who can do what, against the local Supabase (`npx supabase start`).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, expect, test } from "vitest";
import type { Database } from "../lib/supabase/types";

const url = process.env.TEST_SUPABASE_URL ?? "http://127.0.0.1:54321";
// The fixed key every local Supabase uses; not a secret.
const key =
  process.env.TEST_SUPABASE_KEY ??
  "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

type Client = SupabaseClient<Database>;
const visitor = (): Client =>
  createClient(url, key, { auth: { persistSession: false } });

// Hosts use Discord on the site. Email stands in for it here.
async function newHost() {
  const client = visitor();
  const { error } = await client.auth.signUp({
    email: `${crypto.randomUUID()}@example.com`,
    password: crypto.randomUUID(),
  });
  if (error) throw error;
  return client;
}

async function newPlayer() {
  const client = visitor();
  const { error } = await client.auth.signInAnonymously();
  if (error) throw error;
  return client;
}

async function newBoard(host: Client) {
  const { data: id, error } = await host.rpc("create_board", {
    board_name: "Test board",
    board_size: 3,
    team_names: ["Red", "Blue"],
  });
  if (error) throw error;
  const { data: teams } = await host
    .from("teams")
    .select("id, name")
    .eq("board_id", id)
    .order("name", { ascending: false });
  const [red, blue] = teams!.map((team) => team.id);
  return { id, red, blue, code: await codeOf(host, id) };
}

async function codeOf(client: Client, id: string) {
  const { data } = await client
    .from("invites")
    .select("code")
    .eq("board_id", id)
    .maybeSingle();
  return data?.code ?? "";
}

const join = (client: Client, code: string, rsn: string, team: string) =>
  client.rpc("join_board", { invite_code: code, player_name: rsn, team });

let host: Client;
let otherHost: Client;
let ann: Client;
let bob: Client;

beforeAll(async () => {
  [host, otherHost, ann, bob] = await Promise.all([
    newHost(),
    newHost(),
    newPlayer(),
    newPlayer(),
  ]);
});

test("only a signed-in host can create a board", async () => {
  const args = { board_name: "Nope", board_size: 3, team_names: ["Red"] };
  expect((await ann.rpc("create_board", args)).error?.code).toBe("42501");
  expect((await visitor().rpc("create_board", args)).error).not.toBeNull();
});

test("a new board has its tiles, teams and invite", async () => {
  const board = await newBoard(host);
  const { count } = await host
    .from("tiles")
    .select("*", { count: "exact", head: true })
    .eq("board_id", board.id);
  expect(count).toBe(9);
  expect(board.code).toMatch(/^[0-9a-f]{32}$/);
});

test("an invite can be looked up without a session, and only by its code", async () => {
  const board = await newBoard(host);
  const { data } = await visitor().rpc("get_invite", {
    invite_code: board.code,
  });
  expect(data).toMatchObject({
    board_name: "Test board",
    teams_locked: false,
    teams: [
      { name: "Blue", players: 0 },
      { name: "Red", players: 0 },
    ],
  });
  const wrong = await visitor().rpc("get_invite", { invite_code: "nope" });
  expect(wrong.data).toBeNull();
  expect((await visitor().from("boards").select()).error).not.toBeNull();
});

test("a player sees a board only after joining it, and never its invite", async () => {
  const board = await newBoard(host);
  const other = await newBoard(otherHost);
  const seen = async (id: string) =>
    (await ann.from("boards").select("id").eq("id", id)).data?.length;

  expect(await seen(board.id)).toBe(0);
  expect((await join(ann, board.code, "Ann", board.red)).data).toBe(board.id);
  expect(await seen(board.id)).toBe(1);
  expect(await seen(other.id)).toBe(0);
  expect(await codeOf(ann, board.id)).toBe("");
});

test("a player can't join another board's team", async () => {
  const board = await newBoard(host);
  const other = await newBoard(host);
  const joined = await join(ann, board.code, "Ann", other.red);
  expect(joined.error?.message).toBe("Pick a team.");

  await join(ann, board.code, "Ann", board.red);
  const moved = await ann.rpc("switch_team", {
    board: board.id,
    team: other.red,
  });
  expect(moved.error?.message).toBe("Pick a team.");
});

test("names must be valid and unique on a board", async () => {
  const board = await newBoard(host);
  for (const bad of ["", "thirteenchars", "<b>hi</b>", " - "]) {
    const { error } = await join(ann, board.code, bad, board.red);
    expect(error?.message, bad).toMatch(/^Enter your RuneScape name/);
  }
  expect((await join(ann, board.code, " Iron Ann ", board.red)).error).toBeNull();
  const taken = await join(bob, board.code, "iron_ann", board.blue);
  expect(taken.error?.message).toMatch(/already on this board/);
});

test("joining twice keeps the first entry", async () => {
  const board = await newBoard(host);
  await join(ann, board.code, "Ann", board.red);
  expect((await join(ann, board.code, "Other", board.blue)).data).toBe(board.id);
  const { data } = await ann
    .from("players")
    .select("rsn, team_id")
    .eq("board_id", board.id);
  expect(data).toEqual([{ rsn: "Ann", team_id: board.red }]);
});

test("locking teams stops joining and switching", async () => {
  const board = await newBoard(host);
  await join(ann, board.code, "Ann", board.red);
  const move = (team: string) =>
    ann.rpc("switch_team", { board: board.id, team });
  expect((await move(board.blue)).error).toBeNull();

  await host.from("boards").update({ teams_locked: true }).eq("id", board.id);
  expect((await move(board.red)).error?.message).toMatch(/locked/);
  const late = await join(bob, board.code, "Bob", board.red);
  expect(late.error?.message).toMatch(/locked/);
});

test("a replaced link stops working", async () => {
  const board = await newBoard(host);
  const denied = await ann.rpc("replace_invite", { board: board.id });
  expect(denied.error?.code).toBe("42501");

  const { data: code } = await host.rpc("replace_invite", { board: board.id });
  const old = await join(ann, board.code, "Ann", board.red);
  expect(old.error?.message).toMatch(/no longer works/);
  expect((await join(ann, code!, "Ann", board.red)).error).toBeNull();
});

test("players and other hosts can't change a board", async () => {
  const board = await newBoard(host);
  await join(ann, board.code, "Ann", board.red);
  await join(bob, board.code, "Bob", board.red);

  for (const client of [ann, otherHost]) {
    await client.from("boards").update({ name: "Mine" }).eq("id", board.id);
    await client.from("tiles").update({ title: "x" }).eq("board_id", board.id);
    await client.from("teams").update({ name: "x" }).eq("id", board.red);
    await client.from("players").delete().eq("board_id", board.id);
    await client.from("boards").delete().eq("id", board.id);
    const added = await client
      .from("teams")
      .insert({ board_id: board.id, name: "Extra" });
    expect(added.error).not.toBeNull();
  }

  const { data } = await host
    .from("boards")
    .select("name, teams(name), players(rsn), tiles(title)")
    .eq("id", board.id)
    .single();
  expect(data?.name).toBe("Test board");
  expect(data?.teams.map((t) => t.name).sort()).toEqual(["Blue", "Red"]);
  expect(data?.players).toHaveLength(2);
  expect(data?.tiles.every((t) => t.title === "")).toBe(true);
});

test("the host can remove a player, who then loses the board", async () => {
  const board = await newBoard(host);
  await join(ann, board.code, "Ann", board.red);
  await host.from("players").delete().eq("board_id", board.id);
  const { data } = await ann.from("boards").select("id").eq("id", board.id);
  expect(data).toEqual([]);
});

test("a team can go only when empty and not the last one", async () => {
  const board = await newBoard(host);
  await join(ann, board.code, "Ann", board.red);
  const drop = (id: string) => host.from("teams").delete().eq("id", id);
  expect((await drop(board.red)).error?.code).toBe("23503");
  expect((await drop(board.blue)).error).toBeNull();
  await host.from("players").delete().eq("board_id", board.id);
  expect((await drop(board.red)).error?.message).toMatch(/at least one team/);
});

test("deleting a board removes everything on it", async () => {
  const board = await newBoard(host);
  await join(ann, board.code, "Ann", board.red);
  const { error } = await host.from("boards").delete().eq("id", board.id);
  expect(error).toBeNull();
  const { data } = await host.from("teams").select().eq("board_id", board.id);
  expect(data).toEqual([]);
});
