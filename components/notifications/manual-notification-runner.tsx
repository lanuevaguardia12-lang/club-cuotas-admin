"use client";
import {
  type NotificationAuditType,
  type ManualRunKind,
  type ManualRunAction,
} from "@/lib/notifications/manual/types";
import { useRouter } from "next/navigation";
import { useState, useMemo } from "react";
import { getManualRunActions } from "@/lib/notifications/manual/actions";
import { buildSuccessMessage } from "@/lib/notifications/manual/message";
import { LoadingModal } from "@/components/ui/loading-modal";
import { annualMvpNoticeDefaults } from "@/lib/annual-mvp";
import { Button } from "@/components/ui/button";
import { Send, BellRing } from "lucide-react";
export { type NotificationAuditType } from "@/lib/notifications/manual/types";

interface NotificationManualRunPanelProps {
  annualMvpYears: number[] | null;
  period: string;
  selectedType: NotificationAuditType;
}

export function NotificationManualRunPanel({
  annualMvpYears,
  period,
  selectedType,
}: NotificationManualRunPanelProps) {
  const router = useRouter();
  const [chosenYear, setChosenYear] = useState<number>();
  const year = annualMvpYears?.includes(chosenYear ?? 0)
    ? chosenYear
    : annualMvpYears?.[0];
  const actions = useMemo(
    () => getManualRunActions(selectedType, period, year),
    [period, selectedType, year],
  );
  const [loadingKind, setLoadingKind] = useState<ManualRunKind | null>(null);
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState<"error" | "success">("success");

  async function runAction(action: ManualRunAction, body = action.body) {
    const confirmed = window.confirm(
      `¿${action.label}${action.kind === "annual-mvp" ? ` ${action.body.year}` : ""} ahora?`,
    );

    if (!confirmed) {
      return;
    }

    setLoadingKind(action.kind);
    setMessage("");
    setTone("success");

    try {
      const response = await fetch(action.path, {
        body: JSON.stringify(body),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });
      const result = (await response.json().catch(() => null)) as Record<
        string,
        unknown
      > | null;

      if (!response.ok) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "No se pudo enviar la notificación.",
        );
      }

      setMessage(buildSuccessMessage(action.kind, result));
      router.refresh();
    } catch (error) {
      setTone("error");
      setMessage(
        error instanceof Error ? error.message : "No se pudo enviar la notificación.",
      );
    } finally {
      setLoadingKind(null);
    }
  }

  if (actions.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {selectedType === "annual-mvp"
          ? annualMvpYears
            ? "Publicá una votación en Encuestas para enviar el aviso."
            : "No se pudieron cargar las votaciones."
          : "Elegí un tipo para enviar una rutina puntual."}
      </p>
    );
  }

  const loadingAction = actions.find((action) => action.kind === loadingKind);
  const annualNotice = actions.find((action) => action.kind === "annual-mvp");

  return (
    <div className="grid gap-2 sm:justify-items-end">
      <LoadingModal
        open={Boolean(loadingAction)}
        description={loadingAction?.loadingLabel}
      />
      {annualNotice ? (
        <form
          className="w-full min-w-0 sm:w-96"
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            void runAction(annualNotice, {
              ...annualNotice.body,
              title: fields.get("title"),
              message: fields.get("message"),
            });
          }}
        >
          <fieldset className="grid gap-3" disabled={Boolean(loadingKind)}>
            <label className="grid gap-1.5 text-sm font-medium">
              Año de la votación
              <select
                value={year}
                onChange={(event) => setChosenYear(Number(event.target.value))}
                className="border-input bg-background h-9 w-fit rounded-md border px-2 text-sm"
              >
                {annualMvpYears?.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Título
              <input
                required
                name="title"
                maxLength={120}
                defaultValue={annualMvpNoticeDefaults.title}
                className="border-input bg-background h-9 rounded-md border px-3 text-sm font-normal"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Texto
              <textarea
                required
                name="message"
                maxLength={2000}
                rows={3}
                defaultValue={annualMvpNoticeDefaults.message}
                className="border-input bg-background rounded-md border px-3 py-2 text-sm font-normal"
              />
            </label>
            <Button
              type="submit"
              size="sm"
              className="justify-self-start sm:justify-self-end"
            >
              <Send />
              {annualNotice.label}
            </Button>
          </fieldset>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {actions.map((action) => (
            <Button
              key={action.kind}
              type="button"
              size="sm"
              onClick={() => void runAction(action)}
              disabled={Boolean(loadingKind)}
            >
              {action.kind === "fee-reminder" ? <BellRing /> : <Send />}
              {action.label}
            </Button>
          ))}
        </div>
      )}
      {message ? (
        <p
          className={
            tone === "error"
              ? "text-destructive max-w-md text-xs sm:text-right"
              : "text-muted-foreground max-w-md text-xs sm:text-right"
          }
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
