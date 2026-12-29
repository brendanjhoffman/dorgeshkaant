import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { goldButton, NotConnected, Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { supabaseReady } from "@/lib/supabase/config";
import { createClient, getVisitor } from "@/lib/supabase/server";
import { CreateBoardForm } from "./create-board-form";

export const metadata: Metadata = { title: "My boards | Dorgeshkaant" };

export default async function BoardsPage() {
  if (!supabaseReady) return <NotConnected />;
  const supabase = await createClient();
  const visitor = await getVisitor(supabase);
  if (!visitor) redirect("/login");

  const { data: boards, error } = await supabase
    .from("boards")
    .select("id, name, host_id")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (
    <Page title="My boards">
      {boards.length > 0 ? (
        <ul className="mb-10 divide-y divide-zinc-700 border-y border-zinc-700">
          {boards.map((board) => (
            <li key={board.id}>
              <Link
                href={`/boards/${board.id}`}
                className="flex justify-between gap-4 py-3 text-white hover:text-yellow-300"
              >
                <span className="min-w-0 break-words">{board.name}</span>
                <span className="shrink-0 text-zinc-400">
                  {board.host_id === visitor.id ? "Host" : "Player"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-10 text-white">
          No boards yet. To play on someone else&apos;s, open the link they sent
          you.
        </p>
      )}

      <h2 className="mb-4 text-xl text-yellow-300">Make a board</h2>
      {visitor.isAnonymous ? (
        <Button asChild className={goldButton}>
          <Link href="/login">Sign in to host</Link>
        </Button>
      ) : (
        <CreateBoardForm />
      )}

      {!visitor.isAnonymous && (
        <form action="/auth/signout" method="post" className="mt-12">
          <button className="text-zinc-400 underline hover:text-white">
            Sign out
          </button>
        </form>
      )}
    </Page>
  );
}
