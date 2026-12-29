"use client";

import { useState } from "react";
import { goldButton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function DiscordButton({
  next,
  keepPlayer,
}: {
  next: string;
  /** Attach Discord to the player already in this browser. */
  keepPlayer: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setBusy(true);
    setFailed(false);
    const { auth } = createClient();
    const redirectTo = `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const request = { provider: "discord" as const, options: { redirectTo } };
    const { error } = keepPlayer
      ? await auth.linkIdentity(request)
      : await auth.signInWithOAuth(request);
    // On success the browser is already on its way to Discord.
    if (error) {
      setBusy(false);
      setFailed(true);
    }
  }

  return (
    <>
      <Button size="lg" className={goldButton} disabled={busy} onClick={signIn}>
        Continue with Discord
      </Button>
      {failed && (
        <p role="alert" className="text-red-400">
          Couldn&apos;t reach Discord. Please try again.
        </p>
      )}
    </>
  );
}
