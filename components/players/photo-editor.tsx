"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Camera, Minus, Plus, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  centered,
  originalFraming,
  savedFraming,
  type Framing,
} from "@/lib/players/photo-framing";
import { Button } from "@/components/ui/button";
import {
  drawProfilePhoto,
  openProfilePhoto,
  photoRect,
  resizeProfilePhoto,
} from "@/lib/resize-profile-photo";

type Props = {
  name: string;
  value?: string;
  onApply: (photo: string) => void;
  disabled?: boolean;
  compact?: boolean;
};

type Draft = { image: HTMLImageElement; framing: Framing };

export function PhotoEditor({ name, value, onApply, disabled, compact }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [guides, setGuides] = useState(true);
  const source = useRef<(Draft & { result: string }) | null>(null);
  const request = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);

  useEffect(() => {
    if (source.current?.result !== value) source.current = null;
  }, [value]);

  // El portal del diálogo puede montarse después de recuperar el borrador.
  const drawPreview = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (canvas && draft) drawProfilePhoto(canvas, draft.image, draft.framing);
    },
    [draft],
  );

  async function load(file?: File) {
    const id = ++request.current;
    setBusy(true);
    setMessage("");
    try {
      let image: HTMLImageElement;
      if (file) {
        image = await openProfilePhoto(file);
      } else {
        image = new Image();
        image.src = value || "";
        await image.decode();
      }
      if (id === request.current) {
        const framing = file
          ? originalFraming(file.name, image.naturalWidth, image.naturalHeight)
          : savedFraming(name, value);
        setDraft({ image, framing });
      }
    } catch (error) {
      if (id === request.current)
        setMessage(
          error instanceof Error && error.message.includes("foto")
            ? error.message
            : "No se pudo abrir la imagen. Probá con otro archivo.",
        );
    } finally {
      if (id === request.current) setBusy(false);
    }
  }

  function toggle(next: boolean) {
    setOpen(next);
    setMessage("");
    setBusy(false);
    drag.current = null;
    request.current++;
    const previous = source.current;
    if (next && value && previous?.result === value) setDraft(previous);
    else {
      setDraft(undefined);
      if (next && value) void load();
    }
  }

  function adjust(change: Partial<Framing>) {
    setDraft((prev) => {
      if (!prev) return prev;
      const framing = { ...prev.framing, ...change };
      const { x, y } = photoRect(
        prev.image.naturalWidth,
        prev.image.naturalHeight,
        framing,
      );
      return { image: prev.image, framing: { x, y, zoom: framing.zoom } };
    });
  }

  function apply() {
    if (!draft || busy) return;
    try {
      const result = resizeProfilePhoto(draft.image, draft.framing);
      source.current = { ...draft, result };
      onApply(result);
      toggle(false);
    } catch {
      setMessage("No se pudo preparar la foto. Probá con otra imagen.");
    }
  }

  const { x, y, zoom } = draft?.framing ?? centered;
  const zoomPercent = Math.round(zoom * 100);
  return (
    <Dialog.Root open={open} onOpenChange={toggle}>
      <Dialog.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={value ? "Ajustar foto" : "Cargar foto"}
          className={
            compact
              ? "bg-background text-foreground absolute -right-2 -bottom-2 size-10 rounded-full p-0 shadow-sm"
              : undefined
          }
        >
          <Camera />
          {!compact && (value ? "Ajustar foto" : "Cargar foto")}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65" />
        <Dialog.Content className="bg-background text-foreground fixed top-1/2 left-1/2 z-50 max-h-[94dvh] w-[min(94vw,420px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl shadow-xl">
          <div className="grid gap-3 p-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-bold">Ajustar foto</Dialog.Title>
              <Dialog.Close asChild>
                <Button type="button" size="icon" variant="ghost" aria-label="Cerrar">
                  <X />
                </Button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="text-muted-foreground text-sm">
              Arrastrá la foto para centrar la cara. Alineá los ojos con la línea celeste
              y dejá aire sobre la cabeza.
            </Dialog.Description>
            <div className="relative mx-auto aspect-[1.08] w-full max-w-[min(39dvh,340px)] overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_58%_100%,#2775bc,#103c7a_52%,#081f45)] text-white">
              <canvas
                ref={drawPreview}
                width="600"
                height="600"
                tabIndex={0}
                aria-label="Vista previa del plantel. Usá las flechas para mover la foto."
                className="absolute inset-y-0 left-1/2 h-full w-auto -translate-x-1/2 cursor-grab touch-none focus-visible:outline-2 focus-visible:-outline-offset-2 active:cursor-grabbing"
                onPointerDown={(e) => {
                  if (!draft || busy || !e.isPrimary) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const size = e.currentTarget.getBoundingClientRect().height;
                  drag.current = {
                    x: e.clientX / size - x,
                    y: e.clientY / size - y,
                    id: e.pointerId,
                  };
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  if (!d || d.id !== e.pointerId) return;
                  const size = e.currentTarget.getBoundingClientRect().height;
                  adjust({ x: e.clientX / size - d.x, y: e.clientY / size - d.y });
                }}
                onLostPointerCapture={() => {
                  drag.current = null;
                }}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 0.05 : 0.01;
                  if (
                    !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
                  )
                    return;
                  e.preventDefault();
                  adjust({
                    x:
                      x +
                      (e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0),
                    y:
                      y +
                      (e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0),
                  });
                }}
              />
              <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-transparent from-70% to-[#061b38bf]" />
              {draft && guides && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <span className="absolute top-[6%] w-full border-t border-dashed border-white/70" />
                  <span className="absolute top-[25%] w-full border-t border-cyan-300" />
                  <span className="absolute left-1/2 h-full border-l border-dashed border-white/50" />
                </div>
              )}
              {(!draft || busy) && (
                <div
                  className="absolute inset-0 grid place-content-center bg-[#041b3c]/80 text-sm"
                  role="status"
                >
                  {busy ? "Procesando foto…" : "Elegí una foto para empezar"}
                </div>
              )}
            </div>
            {draft && (
              <>
                <div className="flex items-center gap-3">
                  <canvas
                    ref={drawPreview}
                    width="128"
                    height="128"
                    aria-label="Vista previa del avatar"
                    className="size-12 rounded-full bg-[#103c7a]"
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={guides}
                      onChange={(e) => setGuides(e.target.checked)}
                    />
                    Guías
                  </label>
                  <Button
                    type="button"
                    className="ml-auto"
                    variant="ghost"
                    size="sm"
                    onClick={() => adjust(centered)}
                  >
                    <RotateCcw />
                    Restablecer
                  </Button>
                </div>
                <div className="flex items-center justify-between text-sm font-semibold">
                  Zoom <output>{zoomPercent}%</output>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Alejar"
                    disabled={zoomPercent <= 50}
                    onClick={() => adjust({ zoom: Math.max(50, zoomPercent - 5) / 100 })}
                  >
                    <Minus />
                  </Button>
                  <input
                    type="range"
                    min="50"
                    max="400"
                    value={zoomPercent}
                    className="h-9 min-w-0 flex-1 accent-blue-600"
                    aria-label="Zoom"
                    onChange={(e) => adjust({ zoom: e.target.valueAsNumber / 100 })}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Acercar"
                    disabled={zoomPercent >= 400}
                    onClick={() => adjust({ zoom: Math.min(400, zoomPercent + 5) / 100 })}
                  >
                    <Plus />
                  </Button>
                </div>
              </>
            )}
            <input
              ref={input}
              className="hidden"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void load(file);
              }}
            />
            <Button
              type="button"
              disabled={busy}
              variant="outline"
              onClick={() => input.current?.click()}
            >
              <Camera />
              {draft ? "Cambiar foto" : "Elegir foto"}
            </Button>
            {message && (
              <p role="alert" className="text-destructive text-sm">
                {message}
              </p>
            )}
            <p className="text-muted-foreground text-xs">
              JPG, PNG, WebP o HEIC. Después de aplicar, guardá los cambios en el
              formulario.
            </p>
          </div>
          <div className="bg-background sticky bottom-0 flex justify-end gap-2 border-t p-3">
            <Dialog.Close asChild>
              <Button type="button" variant="ghost">
                Cancelar
              </Button>
            </Dialog.Close>
            <Button type="button" disabled={!draft || busy} onClick={apply}>
              Aplicar foto
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
