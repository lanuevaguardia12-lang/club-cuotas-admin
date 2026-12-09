"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { LogoutButton } from "@/components/auth/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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
          size="icon"
          className="size-10 overflow-hidden rounded-full border p-0"
          aria-label={`Abrir menú de ${user.name}`}
        >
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
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-[min(88vw,360px)] flex-col gap-0 p-0">
        <div className="border-border border-b px-5 py-6 pr-14">
          <SheetTitle>Mi cuenta</SheetTitle>
          <SheetDescription className="mt-1">
            {user.name} · {roleLabels[user.role]}
          </SheetDescription>
        </div>

        <nav aria-label="Opciones de cuenta" className="grid gap-1 p-3">
          <SheetClose asChild>
            <Link
              href="/account?section=personal"
              className="hover:bg-accent focus-visible:bg-accent flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium outline-none"
            >
              <UserRound className="size-4" aria-hidden="true" />
              Información personal
            </Link>
          </SheetClose>
        </nav>

        <div className="border-border mt-auto grid gap-2 border-t p-3">
          <ThemeToggle showLabel />
          <SheetClose asChild>
            <LogoutButton
              className="w-full justify-start"
              variant="ghost"
              size="default"
            />
          </SheetClose>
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
