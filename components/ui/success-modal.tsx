"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { CheckCircle2, X } from "lucide-react";

import { Button } from "@/components/ui/button";

export function SuccessModal({
  message,
  onClose,
  title = "Guardado correctamente",
}: {
  message: string;
  onClose: () => void;
  title?: string;
}) {
  return (
    <Dialog.Root open={Boolean(message)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/60" />
        <Dialog.Content className="border-border bg-card text-card-foreground fixed top-1/2 left-1/2 z-[111] grid w-[calc(100%_-_2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border p-5 shadow-xl outline-none">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-600" />
            <div className="grid gap-1">
              <Dialog.Title className="font-semibold">{title}</Dialog.Title>
              <Dialog.Description className="text-muted-foreground text-sm">
                {message}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Cerrar"
                className="text-muted-foreground hover:text-foreground -mt-1 -mr-1 rounded p-1"
              >
                <X className="size-4" />
              </button>
            </Dialog.Close>
          </div>
          <Dialog.Close asChild>
            <Button type="button" className="w-full">
              Aceptar
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
