"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, House } from "lucide-react";
import { cn } from "@/core/lib/utils";

const links = [
  { href: "/", label: "Tổng quan", icon: House },
  { href: "/learning", label: "Học tập", icon: BookOpen },
] as const;

export function AppNavigation() {
  const pathname = usePathname();
  return (
    <div className="md:min-h-dvh md:border-r md:bg-sidebar md:px-4 md:py-8">
      <div className="hidden px-3 md:block">
        <Link href="/" className="inline-flex min-h-11 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">N</span>
          <span className="text-lg font-bold tracking-tight">Nexus</span>
        </Link>
        <p className="mt-2 text-xs text-muted-foreground">LifeOS của bạn</p>
      </div>
      <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pt-2 backdrop-blur md:static md:mt-10 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <ul className="flex justify-around gap-2 md:flex-col">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href} className="min-w-0 flex-1 md:flex-none">
                <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm", active && "bg-primary/10 text-primary ring-1 ring-primary/25")}>
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
