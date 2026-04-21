import Link from "next/link";
import { BarChart2, Plus, History } from "lucide-react";

import { getSession } from "@/modules/auth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LogoutButton } from "@/components/logout-button";

export async function Sidebar() {
  const user = await getSession();
  const emailInitial = user?.email?.[0]?.toUpperCase() ?? "U";
  const emailDisplay = user?.email ?? "";

  return (
    <aside className="w-[240px] h-screen bg-card border-r flex flex-col flex-shrink-0">
      {/* Logo area — 56px tall per UI-SPEC */}
      <div className="h-[56px] flex items-center px-4 gap-2">
        <BarChart2 className="h-5 w-5" />
        <span className="text-sm font-semibold">ProSEOr</span>
      </div>

      {/* Primary nav */}
      <nav className="flex-1 px-2 py-2">
        <Link href="/dashboard/analysis">
          <Button
            variant="ghost"
            className="w-full justify-start h-[40px] px-2 text-sm font-semibold"
          >
            Analysis
          </Button>
        </Link>
        <Link
          href="/dashboard/history"
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <History className="h-4 w-4" />
          History
        </Link>
      </nav>

      <Separator />

      {/* New Analysis CTA — always visible, default variant (accent) */}
      <div className="px-2 py-3">
        <Link href="/dashboard/analysis">
          <Button className="w-full h-[44px] font-semibold gap-2">
            <Plus className="h-4 w-4" />
            New Analysis
          </Button>
        </Link>
      </div>

      <Separator />

      {/* User section */}
      <div className="flex items-center gap-2 px-4 py-3">
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarFallback className="text-sm">{emailInitial}</AvatarFallback>
        </Avatar>
        <span className="text-sm text-muted-foreground truncate flex-1">
          {emailDisplay}
        </span>
        <LogoutButton />
      </div>
    </aside>
  );
}
