import { Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { parseLocalizedNumberInput } from "@/lib/fee-calculator/parse-localized-number-input";
import { Field } from "@/components/fee-calculator/field";
import type { useCostEditor } from "@/components/fee-calculator/use-cost-editor";

export function CostEditor({ editor }: { editor: ReturnType<typeof useCostEditor> }) {
  const {
    editingCostName,
    activePlayers,
    applyTemplate,
    cancelEdit,
    handleSubmit,
    handleSaveCost,
    register,
    errors,
    selectedType,
    assignmentMode,
    assignedPlayerIds,
    isSubmitting,
    costError,
    savingMessage,
  } = editor;
  return (
    <div className="grid gap-3">
      <CardHeader>
        <CardTitle>
          {editingCostName ? "Editar costo y beneficios" : "Nuevo costo"}
        </CardTitle>
        <div className="mt-3 flex flex-wrap gap-2">
          <TemplateButton label="Cancha" onClick={() => applyTemplate("court")} />
          <TemplateButton label="DT" onClick={() => applyTemplate("coach")} />
          <TemplateButton label="Carnet" onClick={() => applyTemplate("carnet")} />
          <TemplateButton label="Pelotas" onClick={() => applyTemplate("balls")} />
          <TemplateButton label="Aguas" onClick={() => applyTemplate("water")} />
          <TemplateButton
            label="Adicional Caja"
            onClick={() => applyTemplate("cashExtra")}
          />
          <TemplateButton label="Recupero" onClick={() => applyTemplate("oldRecovery")} />
          <TemplateButton label="Redondeo" onClick={() => applyTemplate("rounding")} />
          <TemplateButton label="Otro" onClick={() => applyTemplate("custom")} />
        </div>
      </CardHeader>
      <CardContent>
        <form
          id="fee-cost-form"
          className="grid gap-4"
          onSubmit={handleSubmit(handleSaveCost)}
        >
          <input type="hidden" {...register("id")} />
          {editingCostName ? (
            <div className="border-primary/30 bg-primary/10 text-primary flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
              <span>Editando {editingCostName}</span>
              <Button type="button" variant="ghost" size="sm" onClick={cancelEdit}>
                <X />
                Cancelar
              </Button>
            </div>
          ) : null}
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nombre del costo" error={errors.name?.message}>
              <input
                {...register("name")}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
            </Field>

            <Field label="Tipo" error={errors.type?.message}>
              <select
                {...register("type")}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              >
                <option value="fixed">Fijo</option>
                <option value="court">Cancha</option>
                <option value="coach">Director técnico</option>
                <option value="custom">Adicional variable</option>
              </select>
              <p className="text-muted-foreground text-xs">
                Los adicionales variables se suman a la cuota final y quedan fuera de la
                base de devoluciones.
              </p>
            </Field>

            <Field label="Mes del costo" error={errors.period?.message}>
              <input
                type="month"
                {...register("period")}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
            </Field>

            <Field
              label={
                selectedType === "court"
                  ? "Costo por jornada"
                  : selectedType === "coach"
                    ? "Costo por hora"
                    : "Monto unitario"
              }
              error={errors.amount?.message}
            >
              <input
                type="text"
                inputMode="decimal"
                placeholder="Ej: 240.000"
                {...register("amount", { setValueAs: parseLocalizedNumberInput })}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
            </Field>

            <Field label="Dividir por personas" error={errors.splitBetween?.message}>
              <input
                type="number"
                min={1}
                step={1}
                {...register("splitBetween", { valueAsNumber: true })}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
            </Field>

            <Field label="Aplicar costo a" error={errors.assignedPlayerIds?.message}>
              <div className="grid gap-2">
                <div className="border-input bg-background grid gap-2 rounded-md border p-3 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      value="all_active"
                      {...register("assignmentMode")}
                    />
                    <span>Todos los activos</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" value="custom" {...register("assignmentMode")} />
                    <span>Elegir jugadores</span>
                  </label>
                </div>
                <select
                  multiple
                  size={Math.min(Math.max(activePlayers.length, 4), 8)}
                  disabled={assignmentMode !== "custom"}
                  {...register("assignedPlayerIds")}
                  className="border-input bg-background focus:ring-ring min-h-28 rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 disabled:opacity-60"
                >
                  {activePlayers.map((player) => (
                    <option key={player.id} value={player.id}>
                      {player.name}
                    </option>
                  ))}
                </select>
                <p className="text-muted-foreground text-xs">
                  El costo se divide por el número cargado arriba y esa parte se suma solo
                  a los jugadores elegidos.
                  {assignmentMode === "custom"
                    ? ` Seleccionados: ${assignedPlayerIds.length}.`
                    : ` Aplica a ${activePlayers.length} activos.`}
                </p>
              </div>
            </Field>

            <Field
              label={
                selectedType === "court"
                  ? "Canchas pronosticadas"
                  : selectedType === "coach"
                    ? "Horas previstas"
                    : "Cantidad estimada"
              }
              error={errors.forecastUnits?.message}
            >
              <input
                type="number"
                min={0}
                step={0.5}
                {...register("forecastUnits", { valueAsNumber: true })}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
            </Field>
          </div>

          <Field label="Notas" error={errors.notes?.message}>
            <textarea
              rows={3}
              {...register("notes")}
              className="border-input bg-background focus:ring-ring rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
            />
          </Field>

          {costError ? (
            <p role="alert" className="text-destructive text-sm">
              {costError}
            </p>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button type="submit" disabled={isSubmitting}>
              {editingCostName ? <Save /> : <Plus />}
              {editingCostName ? "Guardar cambios del costo" : "Guardar costo"}
            </Button>
            {savingMessage ? (
              <span className="text-primary text-sm font-medium">{savingMessage}</span>
            ) : null}
          </div>
        </form>
      </CardContent>
    </div>
  );
}
function TemplateButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick}>
      {label}
    </Button>
  );
}
