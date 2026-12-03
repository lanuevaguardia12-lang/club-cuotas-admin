"use client";

import { useState, useTransition } from "react";

import { createPlayerQuotaExpenseAction } from "@/app/(dashboard)/cash-flow/player-expenses-actions";
import { Button } from "@/components/ui/button";

interface PlayerQuotaExpenseFormProps {
  date: string;
  players: { id: string; name: string }[];
  rivals: { id: string; name: string }[];
}

export function PlayerQuotaExpenseForm({
  date,
  players,
  rivals,
}: PlayerQuotaExpenseFormProps) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  function submit(formData: FormData) {
    setMessage("");
    setSuccess(false);
    startTransition(async () => {
      const result = await createPlayerQuotaExpenseAction({
        date: formData.get("date"),
        rivalId: formData.get("rivalId"),
        concept: formData.get("concept"),
        playerId: formData.get("playerId"),
        amount: formData.get("amount"),
      });
      setSuccess(result.ok);
      setMessage(result.message);
      if (result.ok) {
        const form = document.getElementById(
          "player-quota-expense-form",
        ) as HTMLFormElement | null;
        form?.reset();
      }
    });
  }

  return (
    <section className="border-border bg-card grid gap-4 rounded-xl border p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold">Gasto pagado por un jugador</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          El monto se registra en Cash Flow y se descuenta de la próxima cuota de quien
          pagó.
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
            defaultValue={date}
            required
            className={inputClassName}
          />
        </Field>
        <Field label="Rival (opcional)">
          <select name="rivalId" defaultValue="" className={inputClassName}>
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
            required
            minLength={2}
            maxLength={140}
            placeholder="Ej. árbitro, cancha, traslado"
            className={inputClassName}
          />
        </Field>
        <Field label="Quién pagó">
          <select name="playerId" required defaultValue="" className={inputClassName}>
            <option value="" disabled>
              Seleccioná un jugador
            </option>
            {players.map((player) => (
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
            placeholder="$ 0"
            required
            className={inputClassName}
          />
        </Field>
        <div className="flex flex-col gap-2 sm:col-span-2 xl:col-span-5">
          <Button type="submit" disabled={pending || players.length === 0}>
            {pending ? "Guardando gasto…" : "Guardar gasto"}
          </Button>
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
