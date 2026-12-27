import { Button } from "@/components/ui/button";
import type { UseFormReturn } from "react-hook-form";
import type { PlayerFormValues } from "@/lib/players/player-schema";
import { UserRound } from "lucide-react";
import { useWatch } from "react-hook-form";
import { PhotoEditor } from "@/components/players/photo-editor";

export function PlayerPhotoField({
  form,
  canWrite,
}: {
  form: UseFormReturn<PlayerFormValues>;
  canWrite: boolean;
}) {
  const {
    setValue,
    register,
    control,
    formState: { errors },
  } = form;
  const watchedProfilePhotoDataUrl = useWatch({ control, name: "profilePhotoDataUrl" });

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
                className="size-full object-contain"
              />
            ) : (
              <UserRound className="text-muted-foreground size-8" />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <PhotoEditor
              name={form.getValues("name")}
              value={watchedProfilePhotoDataUrl}
              disabled={!canWrite}
              onApply={(photo) =>
                setValue("profilePhotoDataUrl", photo, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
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
