"use client";

import { Menu } from "lucide-react";
import { getVisibleNavigationItems } from "@/utils/navigation";
import { useState } from "react";

import { BrandMark } from "@/components/brand/brand-mark";
import { ProfileMenu } from "@/components/layout/profile-menu";
import { Sidebar } from "@/components/layout/sidebar";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { useAppSettings } from "@/components/providers/app-settings-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { AuthUser } from "@/types/auth";

interface NavbarProps {
  user: AuthUser;
}

export function Navbar({ user }: NavbarProps) {
  const { settings } = useAppSettings();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="club-topbar sticky top-0 z-30">
      <div className="flex h-16 items-center gap-2 px-3 min-[375px]:gap-3 min-[375px]:px-4 sm:px-6 lg:px-8">
        {getVisibleNavigationItems(user).length > 5 ? (
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Abrir menú"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">Menú principal</SheetTitle>
              <Sidebar
                user={user}
                className="h-full"
                onNavigate={() => setMenuOpen(false)}
              />
            </SheetContent>
          </Sheet>
        ) : null}

        <div className="flex min-w-0 items-center gap-2 lg:hidden">
          <BrandMark
            className="size-9 rounded-full"
            alt={`Escudo de ${settings.clubName}`}
          />
          <span className="truncate text-xs font-semibold min-[360px]:text-sm">
            {settings.clubName}
          </span>
        </div>

        <span className="hidden text-sm font-semibold text-white/80 lg:block">
          {user.name}
        </span>

        <div className="ml-auto flex items-center gap-1 min-[375px]:gap-2">
          <ThemeToggle />
          <NotificationBell user={user} hydrateDelayMs={1200} />
          <ProfileMenu user={user} />
        </div>
      </div>
    </header>
  );
}
