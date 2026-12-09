"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { IdCard, RotateCw, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { BRAND_LOGO_URL } from "@/lib/brand";
import type { AccountProfile } from "@/types/account";

export function DigitalMembershipCard({ profile }: { profile: AccountProfile }) {
  const [open, setOpen] = useState(false);
  const [showBack, setShowBack] = useState(false);
  const player = profile.player;
  const [firstName, ...surnameParts] = profile.name.trim().split(/\s+/).filter(Boolean);
  const surname = surnameParts.join(" ") || "—";
  const memberNumber = player?.id || profile.playerId || "No asignado";
  const birthDate = formatBirthDate(player?.birthDate || profile.birthDate);
  const initials = getInitials(profile.name);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);

    if (!nextOpen) {
      setShowBack(false);
    }
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <IdCard aria-hidden="true" />
        Ver carnet digital
      </Button>

      <Dialog.Root open={open} onOpenChange={handleOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm" />
          <Dialog.Content className="border-border bg-card text-card-foreground fixed top-1/2 left-1/2 z-[111] grid w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 gap-5 rounded-xl border p-4 shadow-2xl outline-none sm:p-6">
            <div className="pr-10">
              <Dialog.Title className="text-lg font-semibold sm:text-xl">
                Carnet digital de socio
              </Dialog.Title>
              <Dialog.Description className="text-muted-foreground mt-1 text-sm">
                Tocá la tarjeta o el botón para ver el dorso.
              </Dialog.Description>
            </div>

            <Dialog.Close asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-3 right-3"
                aria-label="Cerrar carnet digital"
              >
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>

            <div className="[perspective:1400px]">
              <button
                type="button"
                className="focus-visible:ring-ring/50 block w-full rounded-2xl text-left outline-none focus-visible:ring-4"
                onClick={() => setShowBack((current) => !current)}
                aria-label={showBack ? "Ver frente del carnet" : "Ver dorso del carnet"}
                aria-pressed={showBack}
              >
                <div
                  className="relative w-full transition-transform duration-700 [transform-style:preserve-3d]"
                  style={{
                    aspectRatio: "1.586",
                    transform: showBack ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  <article
                    className="absolute inset-0 overflow-hidden rounded-2xl border border-white/20 bg-linear-to-br from-[#06265f] via-[#073b86] to-[#087bb0] p-4 text-white shadow-xl sm:p-6"
                    style={{ backfaceVisibility: "hidden" }}
                    aria-hidden={showBack}
                  >
                    <div className="pointer-events-none absolute -top-20 -right-14 size-52 rounded-full border-[28px] border-white/5" />
                    <div className="pointer-events-none absolute -bottom-24 -left-12 size-56 rounded-full border-[34px] border-[#f4ce0f]/10" />

                    <header className="relative flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.22em] text-white/70 sm:text-xs">
                          LA NUEVA GUARDIA
                        </p>
                        <p className="mt-1 text-sm font-semibold sm:text-base">
                          Carnet de socio
                        </p>
                      </div>
                      <div className="grid size-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 p-1.5 sm:size-14 sm:p-2">
                        <Image
                          src={BRAND_LOGO_URL}
                          alt="Escudo de La Nueva Guardia"
                          width={64}
                          height={64}
                          className="size-full object-contain"
                        />
                      </div>
                    </header>

                    <div className="relative mt-4 grid min-h-0 grid-cols-[76px_minmax(0,1fr)] items-center gap-3 sm:mt-6 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-5">
                      <div className="grid aspect-[4/5] place-items-center overflow-hidden rounded-xl border border-white/35 bg-white/10 shadow-inner">
                        {profile.profilePhotoDataUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={profile.profilePhotoDataUrl}
                            alt={`Foto de ${profile.name}`}
                            className="size-full object-cover"
                          />
                        ) : (
                          <span className="text-2xl font-bold tracking-wider text-white/90 sm:text-4xl">
                            {initials}
                          </span>
                        )}
                      </div>

                      <div className="grid min-w-0 gap-2 sm:gap-3">
                        <MemberField label="Nombre" value={firstName || "—"} />
                        <MemberField label="Apellido" value={surname} />
                        <div className="grid grid-cols-2 gap-3">
                          <MemberField label="N.º de socio" value={memberNumber} />
                          <MemberField label="Nacimiento" value={birthDate} />
                        </div>
                      </div>
                    </div>

                    <div className="absolute right-4 bottom-3 left-4 h-px bg-white/20 sm:right-6 sm:bottom-4 sm:left-6" />
                  </article>

                  <article
                    className="absolute inset-0 grid place-items-center overflow-hidden rounded-2xl border border-white/20 bg-linear-to-br from-[#041b47] via-[#062c69] to-[#075385] text-white shadow-xl"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                    aria-hidden={!showBack}
                  >
                    <div className="pointer-events-none absolute inset-3 rounded-xl border border-white/15" />
                    <div className="relative grid justify-items-center gap-4">
                      <div className="grid size-28 place-items-center rounded-full border border-white/20 bg-white/10 p-4 shadow-lg sm:size-36 sm:p-5">
                        <Image
                          src={BRAND_LOGO_URL}
                          alt="Escudo de La Nueva Guardia"
                          width={160}
                          height={160}
                          className="size-full object-contain"
                        />
                      </div>
                      <p className="text-center text-xs font-bold tracking-[0.3em] text-[#f4ce0f] sm:text-sm">
                        MÁS QUE UN CLUB
                      </p>
                    </div>
                  </article>
                </div>
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              className="justify-self-center"
              onClick={() => setShowBack((current) => !current)}
            >
              <RotateCw aria-hidden="true" />
              {showBack ? "Ver frente" : "Voltear carnet"}
            </Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function MemberField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[8px] font-semibold tracking-[0.16em] text-white/60 uppercase sm:text-[10px]">
        {label}
      </p>
      <p className="mt-0.5 truncate text-xs font-semibold sm:text-base">{value}</p>
    </div>
  );
}

function formatBirthDate(value: string) {
  if (!value) {
    return "No informada";
  }

  const date = new Date(`${value.slice(0, 10)}T12:00:00`);

  if (Number.isNaN(date.getTime())) {
    return "No informada";
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length > 1) {
    return `${parts[0][0]}${parts.at(-1)?.[0]}`.toLocaleUpperCase();
  }

  return parts[0]?.slice(0, 2).toLocaleUpperCase() || "LNG";
}
