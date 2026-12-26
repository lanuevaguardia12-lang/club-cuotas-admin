"use client";

import { ExternalLink } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { navigationIcons } from "@/components/layout/navigation-icons";
import { NavigationLink } from "@/components/ui/navigation-link";
import { getSidebarNavigationItems, isActivePath } from "@/utils/navigation";
import type { AuthUser } from "@/types/auth";

interface SidebarProps {
  onNavigate: () => void;
  user: AuthUser;
}

export function Sidebar({ onNavigate, user }: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPath =
    pathname === "/account" && searchParams.get("section") === "personal"
      ? "/account?section=personal"
      : pathname;
  const visibleItems = getSidebarNavigationItems(user);

  return (
    <nav aria-label="Secciones" className="shrink-0 space-y-1 p-3">
      {visibleItems.map((item) => {
        const Icon = navigationIcons[item.icon];
        const external = item.href.startsWith("https://");

        return (
          <NavigationLink
            key={item.href}
            href={item.href}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
            loadingMessage={`Cargando ${item.label}...`}
            aria-current={isActivePath(currentPath, item.href) ? "page" : undefined}
            onClick={onNavigate}
            className="club-nav-link hover:bg-accent focus-visible:ring-ring aria-[current=page]:bg-secondary aria-[current=page]:text-secondary-foreground flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium outline-none focus-visible:ring-2"
          >
            <Icon className="size-4" aria-hidden="true" />
            {item.label}
            {external && (
              <>
                <ExternalLink
                  className="ml-auto size-3.5 opacity-75"
                  aria-hidden="true"
                />
                <span className="sr-only"> (abre en otra pestaña)</span>
              </>
            )}
          </NavigationLink>
        );
      })}
    </nav>
  );
}
