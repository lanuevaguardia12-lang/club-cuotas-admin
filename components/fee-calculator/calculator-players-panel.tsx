import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateFeeCalculatorPlayerStatus } from "@/app/(dashboard)/fee-calculator/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";
import { type FeeCalculatorData } from "@/types/fee-calculator";
import { EmptyTableState } from "@/components/fee-calculator/table-parts";
import { formatPeriod } from "@/lib/fee-calculator/format";

export function CalculatorPlayersPanel({ data }: { data: FeeCalculatorData }) {
  const router = useRouter();
  const [savingId, setSavingId] = useState("");
  const activePlayers = data.players.filter(
    (player) => player.status === "active",
  ).length;
  const inactivePlayers = data.players.length - activePlayers;

  async function updateStatus(
    player: FeeCalculatorData["players"][number],
    status: "active" | "inactive",
  ) {
    setSavingId(player.id);

    try {
      await updateFeeCalculatorPlayerStatus({
        playerId: player.id,
        playerName: player.name,
        period: data.period,
        status,
      });
      router.refresh();
    } finally {
      setSavingId("");
    }
  }

  return (
    <section className="grid gap-3">
      <LoadingModal
        open={Boolean(savingId)}
        description="Actualizando estado del jugador..."
      />

      <div>
        <h2 className="text-lg font-semibold">Jugadores del calculador</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          El estado se configura solo para {formatPeriod(data.period)}. Solo los activos
          de ese mes entran en la cuota y en el ingreso esperado del Cash Flow.
          {data.players.length > 0
            ? ` ${activePlayers} activos · ${inactivePlayers} inactivos.`
            : ""}
        </p>
      </div>

      {data.players.length === 0 ? (
        <EmptyTableState
          title="Sin jugadores cargados"
          description="Cargá jugadores en la sección Jugadores para poder calcular cuotas."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.players.map((player) => {
            const isActive = player.status === "active";
            const nextStatus = isActive ? "inactive" : "active";

            return (
              <Card key={player.id}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-medium">{player.name}</h3>
                      <Badge variant={isActive ? "success" : "danger"}>
                        {isActive ? "Activo" : "Inactivo"}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {player.category || "Plantel"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant={isActive ? "outline" : "default"}
                    size="sm"
                    disabled={savingId === player.id}
                    onClick={() => updateStatus(player, nextStatus)}
                  >
                    {isActive ? "Inactivar" : "Activar"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
