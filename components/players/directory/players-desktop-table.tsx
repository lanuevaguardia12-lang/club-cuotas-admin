import { PlayerProfileLink } from "./player-profile-link";
import { PlayerActions } from "./player-actions";
import type { PlayerListProps } from "./player-list-props";

export function PlayersDesktopTable({
  canWrite,
  deletingId,
  onDelete,
  onEdit,
  players,
}: PlayerListProps) {
  return (
    <div className="border-border bg-card hidden overflow-hidden rounded-lg border md:block">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1180px] text-sm">
          <thead className="bg-muted/60">
            <tr className="border-border border-b">
              <TableHead>Nombre</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>DNI</TableHead>
              <TableHead>Camiseta</TableHead>
              <TableHead>Nacimiento</TableHead>
              <TableHead>Posición</TableHead>
              <TableHead>Segunda posición</TableHead>
              <TableHead>Observaciones</TableHead>
              <TableHead>Acciones</TableHead>
            </tr>
          </thead>
          <tbody>
            {players.length > 0 ? (
              players.map((player) => (
                <tr key={player.id} className="border-border border-b last:border-b-0">
                  <td className="px-4 py-3 font-medium">
                    <PlayerProfileLink player={player} />
                  </td>
                  <td className="px-4 py-3">{player.phone || "-"}</td>
                  <td className="px-4 py-3">{player.email || "-"}</td>
                  <td className="px-4 py-3">{player.category}</td>
                  <td className="px-4 py-3">{player.dni || "-"}</td>
                  <td className="px-4 py-3">{player.jerseyNumber || "-"}</td>
                  <td className="px-4 py-3">{player.birthDate || "-"}</td>
                  <td className="px-4 py-3">{player.position || "-"}</td>
                  <td className="px-4 py-3">{player.secondPosition || "-"}</td>
                  <td className="px-4 py-3">
                    <span className="line-clamp-2">{player.notes || "-"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <PlayerActions
                      canWrite={canWrite}
                      deletingId={deletingId}
                      onDelete={onDelete}
                      onEdit={onEdit}
                      player={player}
                    />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={11} className="text-muted-foreground h-24 px-4 text-center">
                  No hay jugadores para mostrar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <th className="text-muted-foreground h-12 px-4 text-left align-middle font-medium">
      {children}
    </th>
  );
}
