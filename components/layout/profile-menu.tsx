"use client";

import { Menu } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { LogoutButton } from "@/components/auth/logout-button";
import { Sidebar } from "@/components/layout/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeading, SheetTrigger } from "@/components/ui/sheet";
import { roleLabels } from "@/lib/auth/roles";
import type { AuthUser } from "@/types/auth";

interface ProfileMenuProps {
  user: AuthUser;
}

export function ProfileMenu({ user }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [photoFailed, setPhotoFailed] = useState(false);

  const loadProfilePhoto = useCallback(async () => {
    try {
      const response = await fetch("/api/account/avatar", {
        cache: "no-store",
      });

      if (!response.ok) {
        setPhotoDataUrl("");
        return;
      }

      const data = (await response.json()) as { profilePhotoDataUrl?: string };
      setPhotoDataUrl(data.profilePhotoDataUrl ?? "");
      setPhotoFailed(false);
    } catch {
      setPhotoDataUrl("");
    }
  }, []);

  useEffect(() => {
    void loadProfilePhoto();
  }, [loadProfilePhoto]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);

    if (nextOpen) {
      void loadProfilePhoto();
    }
  }

  const initials = getInitials(user.name, user.username);

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="py-0 pr-1 pl-3"
          aria-label={`Abrir menú de ${user.name}`}
        >
          <Menu aria-hidden="true" />
          <span className="size-8 overflow-hidden rounded-full">
            {photoDataUrl && !photoFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoDataUrl}
                alt=""
                className="size-full object-cover"
                onError={() => setPhotoFailed(true)}
              />
            ) : (
              <span className="bg-primary text-primary-foreground grid size-full place-items-center text-sm font-semibold">
                {initials}
              </span>
            )}
          </span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-[min(88vw,360px)] flex-col gap-0 p-0">
        <SheetHeading title="Menú principal">
          {user.name} · {roleLabels[user.role]}
        </SheetHeading>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
          <Sidebar user={user} onNavigate={() => setOpen(false)} />
          <div className="border-border mt-auto grid shrink-0 gap-2 border-t p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <ThemeToggle showLabel />
            <LogoutButton
              className="w-full justify-start"
              variant="ghost"
              size="default"
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function getInitials(name: string, username: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length > 1) {
    return `${parts[0][0]}${parts.at(-1)?.[0]}`.toLocaleUpperCase();
  }

  if (parts[0]) {
    return parts[0].slice(0, 2).toLocaleUpperCase();
  }

  return username.slice(0, 2).toLocaleUpperCase() || "U";
}
