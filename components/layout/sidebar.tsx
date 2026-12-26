"use client";

import { ExternalLink } from "lucide-react";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand/brand-mark";
import { navigationIcons } from "@/components/layout/navigation-icons";
import { LogoutButton } from "@/components/auth/logout-button";
import { useAppSettings } from "@/components/providers/app-settings-provider";
import { NavigationLink } from "@/components/ui/navigation-link";
import { getSidebarNavigationItems, isActivePath } from "@/utils/navigation";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/types/auth";

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
  user: AuthUser;
}

export function Sidebar({ className, onNavigate, user }: SidebarProps) {
  const pathname = usePathname();
  const { settings } = useAppSettings();
  const visibleItems = getSidebarNavigationItems(user);

  return (
    <aside className={cn("club-sidebar flex h-full min-h-0 flex-col", className)}>
      <div className="flex min-h-16 shrink-0 items-center gap-3 border-b border-white/15 pr-14 pl-5 lg:pr-5">
        {settings.logoUrl ? (
          <div
            className="size-10 shrink-0 rounded-full bg-white bg-contain bg-center bg-no-repeat"
            role="img"
            aria-label={`Escudo de ${settings.clubName}`}
            style={{ backgroundImage: `url("${settings.logoUrl}")` }}
          />
        ) : (
          <BrandMark className="size-10 rounded-full" />
        )}
        <p className="text-sm font-bold">{settings.clubName}</p>
      </div>
      <nav
        aria-label="Secciones"
        className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3"
      >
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
              aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
              onClick={onNavigate}
              className="club-nav-link flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium"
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

      <div className="mt-auto shrink-0 border-t border-white/15 p-4">
        <LogoutButton
          variant="ghost"
          className="w-full justify-start hover:bg-white/10 hover:text-white"
        />
      </div>
    </aside>
  );
}
