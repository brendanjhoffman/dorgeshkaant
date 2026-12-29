import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NotConnected, Page } from "@/components/page";
import { supabaseReady } from "@/lib/supabase/config";
import { createClient, getVisitor } from "@/lib/supabase/server";
import { JoinForm, type Invite } from "./join-form";

export const metadata: Metadata = {
  title: "Join a bingo board | Dorgeshkaant",
  // The address is the invite, so keep it out of search and other sites' logs.
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  if (!supabaseReady) return <NotConnected />;
  const { code } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invite", {
    invite_code: code,
  });
  if (error) throw error;
  const invite = data as Invite | null;

  if (!invite) {
    return (
      <Page title="This link doesn't work">
        <p className="text-white">
          Your host may have replaced it. Ask them for the new one.
        </p>
      </Page>
    );
  }

  const visitor = await getVisitor(supabase);
  if (visitor) {
    const { data: joined } = await supabase
      .from("players")
      .select("id")
      .eq("board_id", invite.board_id)
      .eq("user_id", visitor.id)
      .maybeSingle();
    if (joined) redirect(`/boards/${invite.board_id}`);
  }

  return (
    <Page title={`Join ${invite.board_name}`}>
      {invite.teams_locked ? (
        <p className="text-white">
          The host has locked the teams, so nobody new can join right now.
        </p>
      ) : (
        <JoinForm code={code} teams={invite.teams} />
      )}
    </Page>
  );
}
