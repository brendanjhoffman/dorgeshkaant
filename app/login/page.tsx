import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NotConnected, Page } from "@/components/page";
import { safeNext } from "@/lib/safe-next";
import { supabaseReady } from "@/lib/supabase/config";
import { createClient, getVisitor } from "@/lib/supabase/server";
import { DiscordButton } from "./discord-button";

export const metadata: Metadata = { title: "Host sign-in | Dorgeshkaant" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (!supabaseReady) return <NotConnected />;
  const { next, error } = await searchParams;
  const visitor = await getVisitor(await createClient());
  if (visitor && !visitor.isAnonymous) redirect(safeNext(next));

  // Signing in to an account that already exists leaves the player's
  // anonymous one behind, so say so before doing it.
  const switching = error === "existing" && visitor !== null;
  return (
    <Page title="Host sign-in">
      <div className="space-y-4 text-white">
        {switching ? (
          <p>
            You&apos;ve hosted with this Discord account before. If you continue,
            this browser will switch to it and lose its place on any board you
            joined as a player.
          </p>
        ) : (
          <p>
            Sign in to make a board. Players don&apos;t need to: they join with
            the link you send them.
          </p>
        )}
        {error === "failed" && (
          <p role="alert" className="text-red-400">
            Discord sign-in didn&apos;t finish. Please try again.
          </p>
        )}
        <DiscordButton
          next={safeNext(next)}
          keepPlayer={visitor !== null && !switching}
        />
      </div>
    </Page>
  );
}
