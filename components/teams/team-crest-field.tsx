import { Button } from "@/components/ui/button";
import { TeamCrestPreview } from "./team-crest-preview";
import type { UseFormReturn } from "react-hook-form";
import type { TeamFormInputValues, TeamFormValues } from "@/lib/teams/team-schema";
import { resizeCrestImageFile } from "@/lib/crest-canvas";
import { Camera } from "lucide-react";
import { useRef, type ChangeEvent, type InputHTMLAttributes } from "react";
import { useWatch } from "react-hook-form";
import { DEFAULT_TEAM_CREST_FIT, normalizeTeamCrestFit } from "@/lib/team-profiles";

export function TeamCrestField({
  form,
  setMessage,
  setLoadingMessage,
}: {
  form: UseFormReturn<TeamFormInputValues, unknown, TeamFormValues>;
  setMessage: (text: string) => void;
  setLoadingMessage: (text: string) => void;
}) {
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = form;
  const [watchedName, crest, offsetX, offsetY, zoom] = useWatch({
    control,
    name: ["name", "crestDataUrl", "crestOffsetX", "crestOffsetY", "crestZoom"],
  });
  const watchedCrestDataUrl = crest ?? "";
  const watchedCrestFit = normalizeTeamCrestFit({ offsetX, offsetY, zoom });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  async function handleCrestChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setMessage("");
    setLoadingMessage("Procesando escudo...");

    try {
      const dataUrl = await resizeCrestImageFile(file);
      setValue("crestDataUrl", dataUrl, { shouldDirty: true });
      resetCrestFit();
    } catch {
      setMessage("No se pudo cargar el escudo.");
    } finally {
      setLoadingMessage("");
      event.target.value = "";
    }
  }

  function resetCrestFit() {
    setValue("crestOffsetX", DEFAULT_TEAM_CREST_FIT.offsetX, { shouldDirty: true });
    setValue("crestOffsetY", DEFAULT_TEAM_CREST_FIT.offsetY, { shouldDirty: true });
    setValue("crestZoom", DEFAULT_TEAM_CREST_FIT.zoom, { shouldDirty: true });
  }

  return (
    <>
      <input type="hidden" {...register("crestDataUrl")} />

      <div className="grid gap-2">
        <span className="text-sm font-medium">Escudo</span>
        <div className="flex flex-wrap items-center gap-3">
          <TeamCrestPreview
            crestDataUrl={watchedCrestDataUrl}
            fit={watchedCrestFit}
            name={watchedName}
          />
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleCrestChange}
              type="file"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera />
              Cargar escudo
            </Button>
            {watchedCrestDataUrl ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setValue("crestDataUrl", "", { shouldDirty: true });
                  resetCrestFit();
                }}
              >
                Quitar
              </Button>
            ) : null}
          </div>
        </div>
        {errors.crestDataUrl?.message ? (
          <span className="text-destructive text-sm">{errors.crestDataUrl.message}</span>
        ) : null}
        {watchedCrestDataUrl ? (
          <div className="border-border bg-background grid gap-3 rounded-md border p-3">
            <CrestRange
              label="Zoom"
              max={2.6}
              min={0.7}
              step={0.05}
              value={watchedCrestFit.zoom}
              {...register("crestZoom", { valueAsNumber: true })}
            />
            <CrestRange
              label="Horizontal"
              max={50}
              min={-50}
              step={1}
              value={watchedCrestFit.offsetX}
              {...register("crestOffsetX", { valueAsNumber: true })}
            />
            <CrestRange
              label="Vertical"
              max={50}
              min={-50}
              step={1}
              value={watchedCrestFit.offsetY}
              {...register("crestOffsetY", { valueAsNumber: true })}
            />
            <div className="flex justify-end">
              <Button type="button" size="sm" variant="outline" onClick={resetCrestFit}>
                Centrar escudo
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

function CrestRange({
  label,
  value,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value"> & {
  label: string;
  value: number;
}) {
  return (
    <label className="grid gap-1">
      <span className="flex items-center justify-between gap-3 text-xs font-medium">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {label === "Zoom" ? `${value.toFixed(2)}x` : value}
        </span>
      </span>
      <input className="accent-primary w-full" type="range" {...props} />
    </label>
  );
}
