import Image from "next/image";
import Link from "next/link";
import { goldButton } from "@/components/page";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-4 sm:px-8">
      <Image src="/images/dyz.png" alt="" width={100} height={100} priority />
      <h1 className="mt-4 text-4xl text-yellow-300 sm:text-6xl">
        Bingo for your clan
      </h1>
      <p className="mt-4 text-lg text-white">
        Make a bingo or chutes-and-ladders board for Old School RuneScape, set up
        teams and send your
        clan one link. They join with their RuneScape name, no account needed.
      </p>
      <Button asChild size="lg" className={`${goldButton} mt-6 text-lg`}>
        <Link href="/boards">Host a board</Link>
      </Button>
      <p className="mt-6 text-zinc-400">
        Playing in one? Open the link your host sent you.
      </p>
    </div>
  );
}
