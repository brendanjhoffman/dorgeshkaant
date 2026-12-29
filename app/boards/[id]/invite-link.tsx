"use client";

import { useState } from "react";
import { field, goldButton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function InviteLink({ url }: { url: string }) {
  const [copied, setCopied] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
    } catch {
      // Clipboard blocked: the link is still there to select by hand.
    }
  }

  return (
    <div className="flex max-w-2xl gap-2">
      <Input
        readOnly
        aria-label="Invite link"
        value={url}
        onFocus={(event) => event.target.select()}
        className={field}
      />
      <Button className={goldButton} onClick={copy}>
        {copied === url ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
