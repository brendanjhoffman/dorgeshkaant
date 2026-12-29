"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/action-form";
import { createClient } from "@/lib/supabase/server";

// The database decides who may do each of these. See supabase/migrations.

const text = (form: FormData, name: string) =>
  String(form.get(name) ?? "").trim();

function result(
  boardId: string,
  error: PostgrestError | null,
  messages: Record<string, string> = {}
): ActionState {
  if (!error) {
    revalidatePath(`/boards/${boardId}`);
    return {};
  }
  // P0001 is raised by our own functions, with wording meant for people.
  if (error.code === "P0001") return { error: error.message };
  if (messages[error.code]) return { error: messages[error.code] };
  console.error("Board change failed:", error);
  return { error: "That didn't save. Please try again." };
}

const teamNames = {
  "23505": "Two teams can't have the same name.",
  "23514": "Team names can be up to 30 characters.",
};

export async function createBoard(
  _: ActionState,
  form: FormData
): Promise<ActionState> {
  const supabase = await createClient();
  const shared = {
    board_name: text(form, "name"),
    team_names: text(form, "teams")
      .split("\n")
      .map((name) => name.trim())
      .filter(Boolean),
  };
  const { data: id, error } =
    text(form, "kind") === "chutes"
      ? await supabase.rpc("create_chutes_board", {
          ...shared,
          board_length: Number(text(form, "length")),
        })
      : await supabase.rpc("create_bingo_board", {
          ...shared,
          board_width: Number(text(form, "width")),
          board_height: Number(text(form, "height")),
        });
  if (error) {
    return result("", error, {
      ...teamNames,
      "23514":
        "Board names can be up to 60 characters, and team names up to 30.",
      "42501": "Sign in again to make a board.",
    });
  }
  redirect(`/boards/${id}`);
}

export async function renameBoard(id: string, _: ActionState, form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("boards")
    .update({ name: text(form, "name") })
    .eq("id", id);
  return result(id, error, { "23514": "Use between 1 and 60 characters." });
}

export async function deleteBoard(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.from("boards").delete().eq("id", id);
  if (error) return result(id, error);
  redirect("/boards");
}

export async function setTeamsLocked(id: string, locked: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("boards")
    .update({ teams_locked: locked })
    .eq("id", id);
  return result(id, error);
}

export async function replaceInvite(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("replace_invite", { board: id });
  return result(id, error);
}

export async function addTeam(id: string, _: ActionState, form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("teams")
    .insert({ board_id: id, name: text(form, "name") });
  return result(id, error, teamNames);
}

export async function renameTeam(
  id: string,
  teamId: string,
  _: ActionState,
  form: FormData
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("teams")
    .update({ name: text(form, "name") })
    .eq("id", teamId);
  return result(id, error, teamNames);
}

export async function deleteTeam(id: string, teamId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("teams").delete().eq("id", teamId);
  return result(id, error, {
    "23503": "This team still has players. Remove them first.",
  });
}

export async function removePlayer(id: string, playerId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("players").delete().eq("id", playerId);
  return result(id, error);
}

export async function switchTeam(id: string, _: ActionState, form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("switch_team", {
    board: id,
    team: text(form, "team"),
  });
  return result(id, error, {
    "42501": "You're no longer on this board. Ask your host for the link.",
  });
}

export async function saveTile(
  id: string,
  position: number,
  _: ActionState,
  form: FormData
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tiles")
    .update({ title: text(form, "title"), description: text(form, "description") })
    .eq("board_id", id)
    .eq("position", position);
  return result(id, error, {
    "23514": "Titles can be up to 60 characters, and descriptions up to 500.",
  });
}

export async function addJump(id: string, _: ActionState, form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_jump", {
    board: id,
    from_tile: Number(text(form, "from")),
    to_tile: Number(text(form, "to")),
  });
  return result(id, error);
}

export async function removeJump(id: string, jumpId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("jumps").delete().eq("id", jumpId);
  return result(id, error);
}
