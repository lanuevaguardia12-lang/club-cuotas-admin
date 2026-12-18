import { Plus, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  applyFundraisingBenefit,
  deleteFundraisingBenefit,
} from "@/app/(dashboard)/fee-calculator/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";
import { ALL_FUNDRAISING_SOURCES } from "@/lib/fundraising";
import { type FeeCalculatorCost, type FeeCalculatorData } from "@/types/fee-calculator";
import { Field } from "@/components/fee-calculator/field";
import { formatPreciseCurrency, formatPeriod } from "@/lib/fee-calculator/format";
import { AppliedBenefits } from "@/components/fee-calculator/applied-benefits";
import { buildBenefitPreview } from "@/lib/fee-calculator/benefit-preview";

export function FundraisingBenefitPanel({
  data,
  cost,
  embedded = false,
  blocked = false,
}: {
  data: FeeCalculatorData;
  cost?: FeeCalculatorCost;
  embedded?: boolean;
  blocked?: boolean;
}) {
  const Container = embedded ? "div" : Card;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sourceId, setSourceId] = useState(ALL_FUNDRAISING_SOURCES);
  const costId = cost?.id ?? "";
  const [selectionMode, setSelectionMode] = useState("all");
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [percent, setPercent] = useState("50");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const applications = (data.benefitApplications ?? []).filter(
    (item) => item.period === data.period && (item.costId ?? "") === costId,
  );
  const sources = (data.fundraisingSources ?? []).filter(
    (source) => source.period <= data.period,
  );
  const selectedSources = sources.filter(
    (source) => sourceId === ALL_FUNDRAISING_SOURCES || source.id === sourceId,
  );

  const { eligiblePreviews, previews, totalDiscount, validPercent, numericPercent } =
    useMemo(
      () =>
        buildBenefitPreview({
          data,
          sourceId,
          costId,
          percent,
          open,
          playerIds: selectionMode === "custom" ? selectedPlayerIds : undefined,
        }),
      [data, sourceId, costId, percent, open, selectionMode, selectedPlayerIds],
    );
  async function handleDeleteBenefit(id: string) {
    if (saving || blocked) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await deleteFundraisingBenefit(id);
      setMessage("Beneficio eliminado. El importe volvió al saldo de los jugadores.");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo eliminar el beneficio.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleApply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      blocked ||
      selectedSources.length === 0 ||
      !validPercent ||
      totalDiscount <= 0 ||
      saving
    )
      return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await applyFundraisingBenefit({
        fundraisingId: sourceId,
        period: data.period,
        percent: numericPercent,
        costId: costId || undefined,
        playerIds: selectionMode === "custom" ? selectedPlayerIds : undefined,
      });
      setMessage("Beneficio aplicado. El saldo restante queda guardado en cada ficha.");
      setOpen(false);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo aplicar el beneficio. Volvé a intentar.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container>
      <LoadingModal open={saving} description="Actualizando beneficios y saldos..." />
      <CardHeader>
        <CardTitle className="text-base">
          {cost ? `Beneficios para ${cost.name}` : "Beneficios de la cuota general"}
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          Usá el saldo de quienes participaron para descontarlo de su cuota de{" "}
          {formatPeriod(data.period)}. La cuota base para devoluciones se mantiene
          separada.
        </p>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={`fundraising-benefit-${costId || "general"}`}
        >
          {open ? <X /> : <Plus />}
          {open ? "Cerrar beneficio" : "Agregar descuento beneficio"}
        </Button>
        {open ? (
          <form
            id={`fundraising-benefit-${costId || "general"}`}
            className="grid gap-4"
            onSubmit={handleApply}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Recaudación">
                <select
                  value={sourceId}
                  onChange={(event) => {
                    setSourceId(event.target.value);
                    setError("");
                    setMessage("");
                  }}
                  required
                  className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
                >
                  <option value={ALL_FUNDRAISING_SOURCES}>
                    Todas las recaudaciones con saldo
                  </option>
                  {sources.map((source) => {
                    return (
                      <option
                        key={source.id}
                        value={source.id}
                        disabled={source.balance <= 0}
                      >
                        {source.concept} · {formatPreciseCurrency(source.balance)}{" "}
                        disponible
                      </option>
                    );
                  })}
                </select>
              </Field>
              <Field
                label="¿Qué % de lo recaudado querés utilizar?"
                error={
                  percent && !validPercent
                    ? "Ingresá un porcentaje mayor a 0 y hasta 100."
                    : undefined
                }
              >
                <input
                  type="number"
                  min={0.01}
                  max={100}
                  step={0.01}
                  value={percent}
                  onChange={(event) => setPercent(event.target.value)}
                  required
                  className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
                />
              </Field>
            </div>
            {sources.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Primero cargá un ingreso de tipo Recaudación y elegí sus participantes en
                Cash Flow.
              </p>
            ) : null}
            <Field label="Jugadores que reciben el beneficio">
              <select
                value={selectionMode}
                onChange={(event) => {
                  setSelectionMode(event.target.value);
                  setSelectedPlayerIds(eligiblePreviews.map((player) => player.playerId));
                }}
                className="border-input bg-background h-10 rounded-md border px-3 text-sm"
              >
                <option value="all">Todos los jugadores con saldo disponible</option>
                <option value="custom">Seleccionar jugadores con saldo</option>
              </select>
              <p className="text-muted-foreground text-xs">
                Solo se incluyen jugadores con saldo a favor y un importe a pagar en{" "}
                {costId ? "este gasto" : "la cuota"}.
              </p>
            </Field>
            {selectionMode === "custom" ? (
              <fieldset className="border-border max-h-60 overflow-y-auto rounded-md border p-3">
                <legend className="px-1 text-sm font-medium">
                  Seleccioná los jugadores
                </legend>
                {eligiblePreviews.map((player) => (
                  <label
                    key={player.playerId}
                    className="flex items-center gap-2 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPlayerIds.includes(player.playerId)}
                      onChange={(event) =>
                        setSelectedPlayerIds((ids) =>
                          event.target.checked
                            ? [...ids, player.playerId]
                            : ids.filter((id) => id !== player.playerId),
                        )
                      }
                    />
                    {player.playerName} · Saldo {formatPreciseCurrency(player.balance)}
                  </label>
                ))}
                {eligiblePreviews.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No hay jugadores con saldo aplicable a esta selección.
                  </p>
                ) : null}
              </fieldset>
            ) : null}
            {selectedSources.length > 0 ? (
              <div className="border-border rounded-md border p-4">
                <p className="font-medium" aria-live="polite">
                  El descuento total es de {formatPreciseCurrency(totalDiscount)}.
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  El porcentaje se calcula sobre el importe original de cada jugador. El
                  descuento se limita al saldo disponible
                  {costId ? ", al importe del gasto elegido" : ""} y a su cuota. El resto
                  permanece a favor. La base para devoluciones no cambia.
                </p>
                <ul className="mt-3 grid gap-2 text-sm">
                  {previews.map((preview) => (
                    <li
                      key={preview.playerId}
                      className="border-border grid gap-1 border-t pt-2 sm:grid-cols-[1fr_auto]"
                    >
                      <span className="font-medium">{preview.playerName}</span>
                      <span>
                        El descuento es de{" "}
                        <strong>{formatPreciseCurrency(preview.discount)}</strong>
                      </span>
                      <span className="text-muted-foreground text-xs sm:col-span-2">
                        {costId ? (
                          <>Gasto: {formatPreciseCurrency(preview.costAmount)} · </>
                        ) : null}
                        Recaudado: {formatPreciseCurrency(preview.amount)} · Disponible:{" "}
                        {formatPreciseCurrency(preview.balance)} · Quedará a favor:{" "}
                        {formatPreciseCurrency(preview.remaining)}
                        {preview.quota <= 0 ? " · Sin cuota a descontar en este mes" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="text-muted-foreground text-xs">
              Se registra el gasto, el descuento y el saldo restante en cada cuenta
              corriente. Un jugador no puede recibir dos veces el mismo beneficio de una
              recaudación para el mismo gasto y mes. Podés eliminar un beneficio para
              devolver su importe al saldo y volver a aplicarlo con otro porcentaje.
            </p>
            {blocked ? (
              <p role="status" className="text-muted-foreground text-sm">
                Guardá o cancelá los cambios del costo antes de modificar sus beneficios.
              </p>
            ) : null}
            {data.summary.quotaStatus !== "defined" ? (
              <p className="text-muted-foreground text-sm">
                Definí la cuota del mes antes de aplicar el beneficio.
              </p>
            ) : null}
            <Button
              type="submit"
              disabled={
                saving ||
                blocked ||
                selectedSources.length === 0 ||
                !validPercent ||
                data.summary.quotaStatus !== "defined" ||
                totalDiscount <= 0
              }
              className="w-fit"
            >
              <Save />
              {costId ? "Aplicar beneficio al gasto" : "Aplicar beneficio a la cuota"}
            </Button>
          </form>
        ) : null}
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        {message ? (
          <p role="status" className="text-primary text-sm">
            {message}
          </p>
        ) : null}

        <AppliedBenefits
          period={data.period}
          applications={applications}
          disabled={saving || blocked}
          onDelete={handleDeleteBenefit}
        />
      </CardContent>
    </Container>
  );
}
