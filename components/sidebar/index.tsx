"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback } from "react";

// The 2025 event keeps its progress in the browser, with export and import.
// Its pages link to each other here, and nothing else on the site links to them.
const OLD_EVENT = "/2025";

interface BoardState {
  selectedTaskId: number | null;
  subtaskStates: Record<number, Record<string, boolean>>;
}

interface ExportData {
  timestamp: string;
  boardStates: Record<string, BoardState>;
}

export function AppSidebar() {
  const pathname = usePathname();
  const onOldPage =
    pathname === OLD_EVENT || pathname.startsWith(`${OLD_EVENT}/`);
  const exportBoardState = useCallback(() => {
    try {
      // Get all board states from localStorage
      const boardStates: Record<string, BoardState> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("board_") && key.endsWith("_state")) {
          const value = localStorage.getItem(key);
          if (value) {
            boardStates[key] = JSON.parse(value) as BoardState;
          }
        }
      }

      // Create export data with timestamp
      const exportData: ExportData = {
        timestamp: new Date().toISOString(),
        boardStates,
      };

      // Create and download file
      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `dorgeshkaant-board-state-${
        new Date().toISOString().split("T")[0]
      }.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exporting board state:", error);
      alert("Failed to export board state");
    }
  }, []);

  const importBoardState = useCallback(() => {
    try {
      // Create file input
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json";
      input.onchange = (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            const importData = JSON.parse(content) as ExportData;

            if (
              !importData.boardStates ||
              typeof importData.boardStates !== "object"
            ) {
              alert("Invalid file format");
              return;
            }

            // Confirm import
            if (
              !confirm(
                "This will overwrite your current board states. Continue?"
              )
            ) {
              return;
            }

            // Import board states
            Object.entries(importData.boardStates).forEach(([key, value]) => {
              localStorage.setItem(key, JSON.stringify(value));
            });

            // Reload the page to reflect changes
            window.location.reload();
          } catch (error) {
            console.error("Error parsing import file:", error);
            alert("Failed to parse import file");
          }
        };
        reader.readAsText(file);
      };
      input.click();
    } catch (error) {
      console.error("Error importing board state:", error);
      alert("Failed to import board state");
    }
  }, []);

  return (
    <Sidebar className="bg-black border-yellow-300 border-r-4 text-center text-yellow-300 sm:text-yellow-300">
      <SidebarHeader className=" bg-black">
        <Link href="/" className="flex flex-col justify-center items-center">
          <h1 className="text-xl font-bold">Dorgeshkaant Bingo</h1>
          <Image
            src="/images/dyzrune.png"
            alt="Dorgeshkaant"
            width={150}
            height={150}
          />
        </Link>
      </SidebarHeader>
      <SidebarContent className="bg-black">
        <SidebarGroup className="bg-black">
          <SidebarMenu className="border-yellow-300 border-b-2 border-t-2 mx-4 py-4 w-auto text-xl">
            <SidebarMenuItem>
              <Link href="/boards">My Boards</Link>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        {onOldPage && (
          <SidebarGroup className="bg-black">
            <h2 className="mb-2 text-yellow-300/70">2025 event</h2>
            <SidebarMenu className="mx-4 w-auto text-lg">
              <SidebarMenuItem>
                <Link href="/2025">Teams</Link>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/2025/main">Main Board</Link>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/2025/weekly">Weekly Board</Link>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/2025/misc">Misc Boards</Link>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>
      {onOldPage && (
      <SidebarFooter className="bg-black p-4 space-y-3">
        <div className="text-sm text-yellow-300 mb-3">
          wom code: BIG HOT DORGINGO
        </div>
        <div className="space-y-2">
          <Button
            onClick={exportBoardState}
            variant="outline"
            size="sm"
            className="w-full bg-black border-yellow-300 text-yellow-300 hover:bg-yellow-300 hover:text-black"
          >
            Export Board State
          </Button>
          <Button
            onClick={importBoardState}
            variant="outline"
            size="sm"
            className="w-full bg-black border-yellow-300 text-yellow-300 hover:bg-yellow-300 hover:text-black"
          >
            Import Board State
          </Button>
        </div>
        {/* <Link href="/settings">
          <Button
            variant="outline"
            size="sm"
            className="w-full bg-black border-yellow-300 text-yellow-300 hover:bg-yellow-300 hover:text-black"
          >
            Settings
          </Button>
        </Link> */}
      </SidebarFooter>
      )}
    </Sidebar>
  );
}
