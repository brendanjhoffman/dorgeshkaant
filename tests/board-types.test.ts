// Checks both kinds of board, against the local Supabase (`npx supabase start`).
import { beforeAll, expect, test } from "vitest";
import { newHost, newPlayer, type Client } from "./clients";

let host: Client;
let otherHost: Client;
let ann: Client;

beforeAll(async () => {
  [host, otherHost, ann] = await Promise.all([
    newHost(),
    newHost(),
    newPlayer(),
  ]);
});

const team_names = ["Red"];

const bingo = (board_width: number, board_height: number, client = host) =>
  client.rpc("create_bingo_board", {
    board_name: "Bingo",
    board_width,
    board_height,
    team_names,
  });
const chutes = (board_length: number, client = host) =>
  client.rpc("create_chutes_board", {
    board_name: "Race",
    board_length,
    team_names,
  });

async function newPath(length = 30) {
  const { data, error } = await chutes(length);
  if (error) throw error;
  return data;
}

// The same query the board page makes.
async function load(id: string, client = host) {
  const { data, error } = await client
    .from("boards")
    .select("*, tiles(position), jumps(id, from_position, to_position)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

const add = (
  board: string,
  from_tile: number,
  to_tile: number,
  client = host
) => client.rpc("add_jump", { board, from_tile, to_tile });

async function joinAs(client: Client, id: string) {
  const { data } = await host
    .from("boards")
    .select("invites(code), teams(id)")
    .eq("id", id)
    .single();
  const { error } = await client.rpc("join_board", {
    invite_code: data!.invites!.code,
    player_name: "Ann",
    team: data!.teams[0].id,
  });
  if (error) throw error;
}

test("a bingo board can be any shape from 2 to 10 a side", async () => {
  for (const [width, height] of [[2, 10], [7, 4]]) {
    const { data: id } = await bingo(width, height);
    const board = await load(id!);
    expect(board).toMatchObject({ kind: "bingo", width, height });
    expect(board.tiles).toHaveLength(width * height);
  }
  for (const [width, height] of [[1, 5], [5, 11], [0, 0]]) {
    const { error } = await bingo(width, height);
    expect(error?.message).toMatch(/from 2 to 10/);
  }
});

test("a path can be 10 to 100 tiles long", async () => {
  for (const length of [10, 100]) {
    const board = await load(await newPath(length));
    expect(board).toMatchObject({ kind: "chutes", width: null, height: null });
    expect(board.tiles).toHaveLength(length);
  }
  for (const length of [9, 101]) {
    expect((await chutes(length)).error?.message).toMatch(/10 to 100/);
  }
});

test("only a signed-in host can create either kind", async () => {
  expect((await bingo(5, 5, ann)).error?.code).toBe("42501");
  expect((await chutes(30, ann)).error?.code).toBe("42501");
});

test("the site from before board types keeps working", async () => {
  const { data: id } = await host.rpc("create_board", {
    board_name: "Old",
    board_size: 4,
    team_names,
  });
  expect(await load(id!)).toMatchObject({
    kind: "bingo",
    size: 4,
    width: 4,
    height: 4,
  });
});

test("the host adds and removes chutes and ladders, and players see them", async () => {
  const id = await newPath();
  await joinAs(ann, id);
  expect((await add(id, 3, 17)).error).toBeNull();
  expect((await add(id, 25, 1)).error).toBeNull();
  expect((await add(id, 20, 30)).error).toBeNull();

  const { jumps } = await load(id, ann);
  expect(
    jumps.map((j) => [j.from_position, j.to_position]).sort((a, b) => a[0] - b[0])
  ).toEqual([[2, 16], [19, 29], [24, 0]]);

  await host.from("jumps").delete().eq("id", jumps[0].id);
  expect((await load(id)).jumps).toHaveLength(2);
});

test("players and other hosts can't change chutes and ladders", async () => {
  const id = await newPath();
  await joinAs(ann, id);
  await add(id, 3, 17);
  for (const client of [ann, otherHost]) {
    expect((await add(id, 5, 9, client)).error?.code).toBe("42501");
    await client.from("jumps").delete().eq("board_id", id);
    const direct = await client
      .from("jumps")
      .insert({ board_id: id, from_position: 5, to_position: 9 });
    expect(direct.error).not.toBeNull();
  }
  expect((await load(id)).jumps).toHaveLength(1);
  const { data } = await otherHost.from("jumps").select().eq("board_id", id);
  expect(data).toEqual([]);
});

test("a chute or ladder needs two free tiles on the path", async () => {
  const id = await newPath();
  await add(id, 3, 17);
  const refused: [number, number, RegExp][] = [
    [0, 5, /from 1 to 30/],
    [5, 31, /from 1 to 30/],
    [5, 5, /two different/],
    [1, 9, /first or last/],
    [30, 9, /first or last/],
    [3, 9, /already has/],
    [9, 17, /already has/],
    [17, 9, /already has/],
    [9, 3, /already has/],
  ];
  for (const [from, to, message] of refused) {
    const { error } = await add(id, from, to);
    expect(error?.message, `${from} to ${to}`).toMatch(message);
  }
  expect((await load(id)).jumps).toHaveLength(1);
});

test("a tile is either a task or a move, never both", async () => {
  const id = await newPath();
  const write = (tile: number, title: string, description = "") =>
    host
      .from("tiles")
      .update({ title, description })
      .eq("board_id", id)
      .eq("position", tile - 1);

  await write(5, "Fire cape");
  await write(6, "", "Details only");
  for (const tile of [5, 6]) {
    expect((await add(id, tile, 20)).error?.message).toMatch(/has a task/);
  }
  // The tile it leads to keeps its task.
  expect((await add(id, 3, 5)).error).toBeNull();
  expect((await write(3, "Zulrah")).error?.message).toMatch(/moves teams/);
  expect((await write(3, "", "Zulrah")).error?.message).toMatch(/moves teams/);
  expect((await write(5, "Infernal cape")).error).toBeNull();

  // Either one can change once the other is gone.
  await write(6, "");
  expect((await add(id, 6, 20)).error).toBeNull();
  await host.from("jumps").delete().eq("board_id", id);
  expect((await write(3, "Zulrah")).error).toBeNull();
});

test("six chutes in a row are refused, whatever the order", async () => {
  const id = await newPath();
  for (const [from, to] of [[20, 2], [21, 3], [22, 4], [24, 5], [25, 6]]) {
    expect((await add(id, from, to)).error).toBeNull();
  }
  expect((await add(id, 23, 7)).error?.message).toMatch(/Six chutes/);
  // A ladder there still lets teams past.
  expect((await add(id, 23, 28)).error).toBeNull();
});

test("a bingo board can't have chutes, and a path deletes cleanly", async () => {
  const { data: grid } = await bingo(5, 5);
  expect((await add(grid!, 2, 9)).error?.message).toMatch(/Only a chutes/);

  const id = await newPath();
  await add(id, 3, 17);
  expect((await host.from("boards").delete().eq("id", id)).error).toBeNull();
  const { data } = await host.from("jumps").select().eq("board_id", id);
  expect(data).toEqual([]);
});
