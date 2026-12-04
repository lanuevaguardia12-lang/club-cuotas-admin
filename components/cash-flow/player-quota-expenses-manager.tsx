"use client";

import { Pencil, Plus, Receipt, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deletePlayerQuotaExpenseAction } from "@/app/(dashboard)/cash-flow/player-expenses-actions";
import { PlayerQuotaExpenseForm } from "@/components/cash-flow/player-quota-expense-form";
import { Button } from "@/components/ui/button";
import { SuccessModal } from "@/components/ui/success-modal";
import type { PlayerQuotaExpense } from "@/types/player-expenses";

interface PlayerQuotaExpensesManagerProps {
  date: string;
  expenses: PlayerQuotaExpense[];
  players: { id: string; name: string; status: string }[];
  rivals: { id: string; name: string }[];
}

export function PlayerQuotaExpensesManager({
  date,
  expenses,
  players,
  rivals,
}: PlayerQuotaExpensesManagerProps) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<PlayerQuotaExpense>();
  const [message, setMessage] = useState("");
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const formPlayers = [
    ...players,
    ...expenses
      .filter((expense) => !players.some((player) => player.id === expense.playerId))
      .map((expense) => ({
        id: expense.playerId,
        name: expense.playerName,
        status: "inactive",
      })),
  ];
  const formRivals = [
    ...rivals,
    ...expenses
      .filter(
        (expense) =>
          expense.rivalId && !rivals.some((rival) => rival.id === expense.rivalId),
      )
      .map((expense) => ({ id: expense.rivalId!, name: expense.rivalName ?? "Rival" })),
  ];

  function closeForm() {
    setShowForm(false);
    setEditingExpense(undefined);
  }

  function deleteExpense(expense: PlayerQuotaExpense) {
    if (
      !window.confirm(
        `¿Eliminar el gasto «${expense.concept}» de ${formatCurrency(expense.amount)}? También se quitará de Cash Flow y del descuento de cuota asociado.`,
      )
    ) {
      return;
    }

    setMessage("");
    startTransition(async () => {
      const result = await deletePlayerQuotaExpenseAction(expense.id);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setConfirmationMessage(result.message);
      router.refresh();
    });
  }

  return (
    <section className="grid gap-4">
      <SuccessModal
        message={confirmationMessage}
        onClose={() => setConfirmationMessage("")}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Historial de gastos</h2>
          <p className="text-muted-foreground text-sm">
            {expenses.length}{" "}
            {expenses.length === 1 ? "gasto cargado" : "gastos cargados"}
          </p>
        </div>
        {!showForm ? (
          <Button
            type="button"
            onClick={() => {
              setEditingExpense(undefined);
              setShowForm(true);
            }}
          >
            <Plus />
            Añadir gasto
          </Button>
        ) : null}
      </div>

      {showForm ? (
        <PlayerQuotaExpenseForm
          key={editingExpense?.id ?? "new"}
          date={date}
          expense={editingExpense}
          players={formPlayers}
          rivals={formRivals}
          onCancel={closeForm}
          onSaved={() => {
            closeForm();
            router.refresh();
          }}
        />
      ) : null}

      {message ? (
        <p role="alert" className="text-destructive rounded-md border p-3 text-sm">
          {message}
        </p>
      ) : null}

      {expenses.length === 0 ? (
        <div className="border-border bg-card grid place-items-center gap-2 rounded-xl border p-8 text-center">
          <Receipt className="text-muted-foreground size-7" aria-hidden="true" />
          <p className="font-medium">Todavía no hay gastos cargados.</p>
          <p className="text-muted-foreground text-sm">
            Usá “Añadir gasto” para registrar el primero.
          </p>
        </div>
      ) : (
        <div className="border-border bg-card overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Concepto</th>
                <th className="px-4 py-3 font-medium">Quién pagó</th>
                <th className="px-4 py-3 font-medium">Rival</th>
                <th className="px-4 py-3 text-right font-medium">Monto</th>
                <th className="px-4 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id} className="border-t">
                  <td className="px-4 py-3 whitespace-nowrap">
                    {formatDate(expense.date)}
                  </td>
                  <td className="px-4 py-3 font-medium">{expense.concept}</td>
                  <td className="px-4 py-3">{expense.playerName}</td>
                  <td className="px-4 py-3">{expense.rivalName || "—"}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                    {formatCurrency(expense.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pending}
                        onClick={() => {
                          setMessage("");
                          setEditingExpense(expense);
                          setShowForm(true);
                        }}
                      >
                        <Pencil />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pending}
                        onClick={() => deleteExpense(expense)}
                      >
                        <Trash2 />
                        Eliminar
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "America/Argentina/Buenos_Aires",
      }).format(date);
}
