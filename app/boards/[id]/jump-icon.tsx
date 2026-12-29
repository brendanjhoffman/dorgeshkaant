import Image from "next/image";
import { cn } from "@/lib/utils";

/** The game's map icon: Agility shortcut for a ladder, dungeon for a chute. */
export function JumpIcon({
  ladder,
  className,
}: {
  ladder: boolean;
  className?: string;
}) {
  return (
    <Image
      src={`/images/map/${ladder ? "agility-shortcut" : "dungeon"}.png`}
      alt=""
      width={15}
      height={15}
      className={cn("shrink-0 [image-rendering:pixelated]", className)}
    />
  );
}
