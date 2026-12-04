"use client";

import { useState, useTransition } from "react";

import {
  createPlayerQuotaExpenseAction,
  updatePlayerQuotaExpenseAction,
} from "@/app/(dashboard)/cash-flow/player-expenses-actions";
import { Button } from "@/components/ui/button";
import { SuccessModal } from "@/components/ui/success-modal";
import type { PlayerQuotaExpense } from "@/types/player-expenses";

interface PlayerQuotaExpenseFormProps {
  date: string;
  players: { id: string; name: string; status?: string }[];
  rivals: { id: string; name: string }[];
  expense?: PlayerQuotaExpense;
  onCancel?: () => void;
  onSaved?: () => void;
}

export function PlayerQuotaExpenseForm({
  date,
  players,
  rivals,
  expense,
  onCancel,
  onSaved,
}: PlayerQuotaExpenseFormProps) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState("");

  function submit(formData: FormData) {
    setMessage("");
    setSuccess(false);
    startTransition(async () => {
      const input = {
        date: formData.get("date"),
        rivalId: formData.get("rivalId"),
        concept: formData.get("concept"),
        playerId: formData.get("playerId"),
        amount: formData.get("amount"),
      };
      const result = expense
        ? await updatePlayerQuotaExpenseAction(expense.id, input)
        : await createPlayerQuotaExpenseAction(input);
      setSuccess(result.ok);
      setMessage(result.message);
      if (result.ok) {
        setConfirmationMessage(result.message);
      }
    });
  }

  return (
    <section className="border-border bg-card grid gap-4 rounded-xl border p-4 sm:p-6">
      <SuccessModal
        message={confirmationMessage}
        onClose={() => {
          setConfirmationMessage("");
          if (success) onSaved?.();
        }}
      />
      <div>
        <h2 className="text-lg font-semibold">
          {expense ? "Editar gasto" : "Gasto pagado por un jugador"}
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          El concepto y el monto aparecen como gasto en Cash Flow, junto con el total
          bruto de cuotas. El importe se resta de la próxima cuota del jugador que pagó.
        </p>
      </div>
      <form
        id="player-quota-expense-form"
        action={submit}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        <Field label="Fecha">
          <input
            name="date"
            type="date"
            defaultValue={expense?.date ?? date}
            required
            className={inputClassName}
          />
        </Field>
        <Field label="Rival (opcional)">
          <select
            name="rivalId"
            defaultValue={expense?.rivalId ?? ""}
            className={inputClassName}
          >
            <option value="">Sin rival</option>
            {rivals.map((rival) => (
              <option key={rival.id} value={rival.id}>
                {rival.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Concepto">
          <input
            name="concept"
            defaultValue={expense?.concept ?? ""}
            required
            minLength={2}
            maxLength={140}
            placeholder="Ej. árbitro, cancha, traslado"
            className={inputClassName}
          />
        </Field>
        <Field label="Quién pagó">
          <select
            name="playerId"
            required
            defaultValue={expense?.playerId ?? ""}
            className={inputClassName}
          >
            <option value="" disabled>
              Seleccioná un jugador
            </option>
            {players
              .filter((player) => expense || player.status !== "inactive")
              .map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Monto">
          <input
            name="amount"
            type="text"
            inputMode="decimal"
            defaultValue={expense?.amount ?? ""}
            placeholder="$ 0"
            required
            className={inputClassName}
          />
        </Field>
        <div className="flex flex-col gap-2 sm:col-span-2 xl:col-span-5">
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              disabled={
                pending || players.every((player) => player.status === "inactive")
              }
            >
              {pending
                ? "Guardando gasto…"
                : expense
                  ? "Guardar cambios"
                  : "Guardar gasto"}
            </Button>
            {onCancel ? (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={pending}
              >
                Cancelar
              </Button>
            ) : null}
          </div>
          {message ? (
            <p
              role={success ? "status" : "alert"}
              className={
                success ? "text-sm text-emerald-700" : "text-destructive text-sm"
              }
            >
              {message}
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <label className="grid content-start gap-2 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

const inputClassName =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 min-h-10 w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-[3px]";
