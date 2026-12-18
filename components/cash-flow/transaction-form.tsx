import { Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type CashFlowScenario, type CashFlowTransactionType } from "@/types/dashboard";
import type { useTransactionEditor } from "@/components/cash-flow/use-transaction-editor";
import {
  type PlayerDirectoryItemForCash,
  FundraisingParticipants,
} from "@/components/cash-flow/fundraising-participants";
import { scenarioLabels } from "@/lib/cash-flow/labels";

export function TransactionForm({
  editor,
  canWrite,
  activeScenario,
  players,
  playersError,
}: {
  editor: ReturnType<typeof useTransactionEditor>;
  activeScenario: CashFlowScenario;
  canWrite: boolean;
  players: PlayerDirectoryItemForCash[];
  playersError?: string;
}) {
  const {
    editingId,
    transactionType,
    repeatsMonthly,
    isFundraising,
    errors,
    handleSubmit,
    onSubmit,
    register,
    setValue,
    cancelEdit,
    message,
    messageIsError,
    isSubmitting,
  } = editor;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {editingId
            ? `Editar movimiento ${scenarioLabels[activeScenario].toLowerCase()}`
            : `Nuevo movimiento ${scenarioLabels[activeScenario].toLowerCase()}`}
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          {activeScenario === "draft"
            ? "Cargá ingresos y gastos hipotéticos por mes para probar escenarios."
            : "Cargá ingresos y gastos reales adicionales al cálculo automático."}
        </p>
      </CardHeader>
      <CardContent>
        <form
          id="cash-flow-form"
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
        >
          <input type="hidden" {...register("id")} />
          <input type="hidden" {...register("scenario")} />
          {editingId ? (
            <div className="border-primary/30 bg-primary/10 text-primary flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
              <span>Editando movimiento</span>
              <Button type="button" variant="ghost" size="sm" onClick={cancelEdit}>
                <X />
                Cancelar
              </Button>
            </div>
          ) : null}

          <Field label="Concepto" error={errors.concept?.message}>
            <input
              {...register("concept")}
              disabled={!canWrite}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo" error={errors.type?.message}>
              <select
                {...register("type")}
                onChange={(event) => {
                  setValue("type", event.target.value as CashFlowTransactionType);
                  if (event.target.value !== "income") {
                    setValue("incomeKind", "general");
                    setValue("participantPlayerIds", []);
                  }
                }}
                disabled={!canWrite}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              >
                <option value="income">Ingreso</option>
                <option value="expense">Gasto</option>
              </select>
            </Field>

            <Field label="Monto" error={errors.amount?.message}>
              <input
                type="number"
                min={0}
                step={isFundraising ? "0.01" : "0.000001"}
                {...register("amount", { valueAsNumber: true })}
                disabled={!canWrite}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
            </Field>

            <Field label="Fecha" error={errors.date?.message}>
              <input
                type="date"
                {...register("date")}
                disabled={!canWrite}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
            </Field>

            <Field label="Mes" error={errors.period?.message}>
              <input
                type="month"
                {...register("period")}
                disabled={!canWrite}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
            </Field>
          </div>

          {transactionType === "income" && activeScenario === "real" ? (
            <Field label="Tipo de ingreso" error={errors.incomeKind?.message}>
              <select
                {...register("incomeKind")}
                onChange={(event) => {
                  const kind = event.target.value as "general" | "fundraising";
                  setValue("incomeKind", kind);
                  if (kind === "fundraising") setValue("repeatsMonthly", false);
                }}
                disabled={!canWrite}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              >
                <option value="general">Ingreso general</option>
                <option value="fundraising">Recaudación</option>
              </select>
            </Field>
          ) : null}

          {isFundraising ? (
            <FundraisingParticipants
              editor={editor}
              players={players}
              canWrite={canWrite}
              playersError={playersError}
            />
          ) : null}

          <label className="border-border bg-background flex min-h-10 items-center justify-between gap-3 rounded-md border px-3">
            <span className="text-sm font-medium">Movimiento recurrente</span>
            <input
              type="checkbox"
              {...register("repeatsMonthly")}
              disabled={!canWrite || isFundraising}
              className="accent-primary size-5"
            />
          </label>

          {repeatsMonthly ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Repite desde" error={errors.startPeriod?.message}>
                <input
                  type="month"
                  {...register("startPeriod")}
                  disabled={!canWrite}
                  className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
                />
              </Field>
              <Field label="Repite hasta" error={errors.endPeriod?.message}>
                <input
                  type="month"
                  {...register("endPeriod")}
                  disabled={!canWrite}
                  className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
                />
              </Field>
            </div>
          ) : null}

          <Field label="Notas" error={errors.notes?.message}>
            <textarea
              {...register("notes")}
              disabled={!canWrite}
              rows={3}
              className="border-input bg-background focus:ring-ring rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
            />
          </Field>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              type="submit"
              disabled={
                !canWrite || isSubmitting || (isFundraising && Boolean(playersError))
              }
            >
              {editingId ? <Save /> : <Plus />}
              {editingId ? "Actualizar" : "Guardar"}
            </Button>
            {message ? (
              <span
                role={messageIsError ? "alert" : "status"}
                className={`text-sm font-medium ${messageIsError ? "text-destructive" : ""}`}
              >
                {message}
              </span>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
function Field({
  children,
  error,
  label,
}: Readonly<{
  children: React.ReactNode;
  error?: string;
  label: string;
}>) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error ? <span className="text-destructive text-sm">{error}</span> : null}
    </label>
  );
}
