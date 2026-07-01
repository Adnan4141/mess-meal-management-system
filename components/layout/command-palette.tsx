"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  LayoutDashboard,
  Settings,
  ShoppingCart,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { getCurrentYearMonth } from "@/lib/date-utils";
import type { SessionUser } from "@/types";

export function CommandPalette({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { year, month } = getCurrentYearMonth();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="hidden items-center gap-2 rounded-md border px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent md:flex"
      >
        <span>Search...</span>
        <kbd className="pointer-events-none rounded border bg-muted px-1.5 font-mono text-xs">Ctrl+K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            <CommandItem onSelect={() => navigate("/dashboard")}>
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Dashboard
            </CommandItem>
            <CommandItem onSelect={() => navigate(`/meals?year=${year}&month=${month}`)}>
              <UtensilsCrossed className="mr-2 h-4 w-4" />
              Today&apos;s Meals
            </CommandItem>
            {user.role === "ADMIN" && (
              <>
                <CommandItem onSelect={() => navigate("/bazaar")}>
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Bazaar
                </CommandItem>
                <CommandItem onSelect={() => navigate("/members")}>
                  <Users className="mr-2 h-4 w-4" />
                  Members
                </CommandItem>
              </>
            )}
            <CommandItem onSelect={() => navigate("/reports")}>
              <FileText className="mr-2 h-4 w-4" />
              Reports
            </CommandItem>
            <CommandItem onSelect={() => navigate("/settings")}>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
