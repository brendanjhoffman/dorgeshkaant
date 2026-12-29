import { cn } from "@/lib/utils";

/** Shared look for buttons and fields on the bingo pages. */
export const goldButton =
  "bg-yellow-300 text-black hover:bg-yellow-400 focus-visible:ring-yellow-300/60";
export const darkButton =
  "bg-black border-yellow-300/60 text-yellow-300 hover:bg-yellow-300 hover:text-black";
export const field =
  "bg-zinc-900 border-zinc-600 text-white placeholder:text-zinc-400";

export function Page({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("w-full max-w-xl px-4 pb-16 pt-4 sm:px-8", className)}>
      <h1 className="mb-6 break-words text-3xl text-yellow-300">{title}</h1>
      {children}
    </div>
  );
}

export function NotConnected() {
  return (
    <Page title="Boards aren't open yet">
      <p className="text-white">
        This site hasn&apos;t been connected to its database. Check back soon.
      </p>
    </Page>
  );
}
