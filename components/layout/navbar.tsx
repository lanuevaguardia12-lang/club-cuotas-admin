"use client";

import { BrandMark } from "@/components/brand/brand-mark";
import { ProfileMenu } from "@/components/layout/profile-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { useAppSettings } from "@/components/providers/app-settings-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import type { AuthUser } from "@/types/auth";

interface NavbarProps {
  user: AuthUser;
}

export function Navbar({ user }: NavbarProps) {
  const { settings } = useAppSettings();

  return (
    <header className="club-topbar sticky top-0 z-30">
      <div className="flex h-16 items-center gap-2 px-3 min-[375px]:gap-3 min-[375px]:px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          {settings.logoUrl ? (
            <div
              className="size-9 shrink-0 rounded-full bg-white bg-contain bg-center bg-no-repeat"
              role="img"
              aria-label={`Escudo de ${settings.clubName}`}
              style={{ backgroundImage: `url("${settings.logoUrl}")` }}
            />
          ) : (
            <BrandMark
              className="size-9 rounded-full"
              alt={`Escudo de ${settings.clubName}`}
            />
          )}
          <span className="truncate text-xs font-semibold min-[360px]:text-sm">
            {settings.clubName}
          </span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1 min-[375px]:gap-2">
          <span className="mr-2 hidden text-sm font-semibold text-white/80 lg:block">
            {user.name}
          </span>
          <ThemeToggle />
          <NotificationBell user={user} hydrateDelayMs={1200} />
          <ProfileMenu user={user} />
        </div>
      </div>
    </header>
  );
}
