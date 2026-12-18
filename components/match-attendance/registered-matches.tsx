import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AttendanceMatch } from "@/types/match-attendance";

export function RegisteredMatches({
  matches,
  pending,
  edit,
}: {
  matches: AttendanceMatch[];
  pending: boolean;
  edit: (match: AttendanceMatch) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Partidos registrados ({matches.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="p-2">Fecha</th>
                <th className="p-2">Rival</th>
                <th className="p-2">Jugadores</th>
                <th className="p-2">DT</th>
                <th className="p-2">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {[...matches].reverse().map((match) => (
                <tr key={match.id} className="border-t">
                  <td className="p-2">{match.date.slice(0, 10)}</td>
                  <td className="p-2">{match.rival}</td>
                  <td className="p-2">{match.players.length}</td>
                  <td className="p-2">{match.coachAttended ? "Sí" : "No"}</td>
                  <td className="p-2">
                    <Button
                      type="button"
                      disabled={pending}
                      variant="outline"
                      size="sm"
                      onClick={() => edit(match)}
                    >
                      Editar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
