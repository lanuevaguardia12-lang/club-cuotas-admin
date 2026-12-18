import { Button } from "@/components/ui/button";
import type { UseFormReturn } from "react-hook-form";
import type { PlayerFormValues } from "@/lib/players/player-schema";
import { Camera, UserRound } from "lucide-react";
import { useRef } from "react";
import { useWatch } from "react-hook-form";
import { resizeProfilePhoto } from "@/lib/resize-profile-photo";

export function PlayerPhotoField({
  form,
  canWrite,
  setMessage,
  setLoadingMessage,
}: {
  form: UseFormReturn<PlayerFormValues>;
  canWrite: boolean;
  setMessage: (message: string) => void;
  setLoadingMessage: (message: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    setValue,
    register,
    control,
    formState: { errors },
  } = form;
  const watchedProfilePhotoDataUrl = useWatch({ control, name: "profilePhotoDataUrl" });
  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setMessage("");
    setLoadingMessage("Procesando foto...");

    try {
      const dataUrl = await resizeProfilePhoto(file);
      setValue("profilePhotoDataUrl", dataUrl, { shouldDirty: true });
    } catch {
      setMessage("No se pudo cargar la foto.");
    } finally {
      setLoadingMessage("");
      event.target.value = "";
    }
  }

  return (
    <>
      <input type="hidden" {...register("profilePhotoDataUrl")} />

      <div className="grid gap-2">
        <span className="text-sm font-medium">Foto de perfil</span>
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-muted grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border">
            {watchedProfilePhotoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={watchedProfilePhotoDataUrl}
                alt="Foto de perfil"
                className="size-full object-cover"
              />
            ) : (
              <UserRound className="text-muted-foreground size-8" />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              disabled={!canWrite}
              onChange={handlePhotoChange}
            />
            <Button
              type="button"
              variant="outline"
              disabled={!canWrite}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera />
              Cargar foto
            </Button>
            {watchedProfilePhotoDataUrl ? (
              <Button
                type="button"
                variant="ghost"
                disabled={!canWrite}
                onClick={() => setValue("profilePhotoDataUrl", "", { shouldDirty: true })}
              >
                Quitar
              </Button>
            ) : null}
          </div>
        </div>
        {errors.profilePhotoDataUrl?.message ? (
          <span className="text-destructive text-sm">
            {errors.profilePhotoDataUrl.message}
          </span>
        ) : null}
      </div>
    </>
  );
}
