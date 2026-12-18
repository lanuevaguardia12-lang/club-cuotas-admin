"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { playerSchema, type PlayerFormValues } from "@/lib/players/player-schema";
import { DirectoryMetrics } from "./directory/directory-metrics";
import { DirectoryResults } from "./directory/directory-results";
import { PlayerForm } from "./directory/player-form";

import {
  deletePlayer,
  restoreDefaultRoster,
  savePlayer,
} from "@/app/(dashboard)/players/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";
import type { PlayerDirectoryData, PlayerDirectoryItem } from "@/types/players";

interface PlayerDirectoryContentProps {
  canWrite: boolean;
  canRestoreRoster: boolean;
  data: PlayerDirectoryData;
}

export function PlayerDirectoryContent({
  canRestoreRoster,
  canWrite,
  data,
}: PlayerDirectoryContentProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [loadingMessage, setLoadingMessage] = useState("");
  const [restoringRoster, setRestoringRoster] = useState(false);
  const [message, setMessage] = useState("");
  const form = useForm<PlayerFormValues>({
    resolver: zodResolver(playerSchema),
    defaultValues: getDefaultValues(),
  });
  const { reset } = form;

  async function onSubmit(values: PlayerFormValues) {
    setMessage("");
    setLoadingMessage(values.id ? "Actualizando jugador..." : "Guardando jugador...");

    try {
      await savePlayer(values);
      reset(getDefaultValues());
      setEditingId("");
      setMessage(values.id ? "Jugador actualizado" : "Jugador creado");
      router.refresh();
      window.setTimeout(() => setMessage(""), 2200);
    } finally {
      setLoadingMessage("");
    }
  }

  function handleEdit(player: PlayerDirectoryItem) {
    setEditingId(player.id);
    reset({
      id: player.id,
      name: player.name,
      phone: player.phone,
      email: player.email,
      category: player.category,
      dni: player.dni,
      preferredFoot: player.preferredFoot ?? "",
      jerseyNumber: player.jerseyNumber,
      profilePhotoDataUrl: player.profilePhotoDataUrl ?? "",
      birthDate: player.birthDate,
      position: player.position,
      secondPosition: player.secondPosition,
      notes: player.notes,
    });
  }

  function handleCancelEdit() {
    setEditingId("");
    reset(getDefaultValues());
  }

  async function handleDelete(player: PlayerDirectoryItem) {
    if (!window.confirm(`¿Eliminar a ${player.name} del listado de jugadores?`)) {
      return;
    }

    setDeletingId(player.id);
    setLoadingMessage(`Eliminando ${player.name}...`);

    try {
      await deletePlayer(player.id);
      setMessage(`${player.name} eliminado`);
      router.refresh();
      window.setTimeout(() => setMessage(""), 2200);
    } finally {
      setDeletingId("");
      setLoadingMessage("");
    }
  }

  async function handleRestoreRoster() {
    if (
      !window.confirm(
        "Esto reemplaza el listado completo por el plantel base de La Nueva Guardia. ¿Continuar?",
      )
    ) {
      return;
    }

    setRestoringRoster(true);
    setMessage("");
    setLoadingMessage("Restaurando plantel base...");

    try {
      const result = await restoreDefaultRoster();

      setMessage(`Plantel restaurado: ${result.players} jugadores`);
      router.refresh();
      window.setTimeout(() => setMessage(""), 2600);
    } finally {
      setRestoringRoster(false);
      setLoadingMessage("");
    }
  }

  return (
    <section className="grid gap-6">
      <LoadingModal open={Boolean(loadingMessage)} description={loadingMessage} />

      {data.source.status === "error" ? (
        <Card className="border-destructive/30 bg-destructive/10">
          <CardContent className="text-destructive p-5 text-sm">
            {data.source.message}
          </CardContent>
        </Card>
      ) : null}

      <DirectoryMetrics players={data.players} />
      {canRestoreRoster ? (
        <Card className="border-[#0094dc]/30 bg-[#0094dc]/5">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">Plantel base La Nueva Guardia</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Reemplaza el ABM actual por el listado oficial cargado en la app.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={restoringRoster}
              onClick={handleRestoreRoster}
            >
              <RotateCcw />
              Restaurar plantel
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
        <PlayerForm
          form={form}
          canWrite={canWrite}
          editingId={editingId}
          message={message}
          setMessage={setMessage}
          setLoadingMessage={setLoadingMessage}
          onSubmit={onSubmit}
          handleCancelEdit={handleCancelEdit}
        />
        <DirectoryResults
          players={data.players}
          canWrite={canWrite}
          deletingId={deletingId}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </div>
    </section>
  );
}

function getDefaultValues(): PlayerFormValues {
  return {
    id: "",
    name: "",
    phone: "",
    email: "",
    category: "Plantel",
    dni: "",
    preferredFoot: "",
    jerseyNumber: "",
    profilePhotoDataUrl: "",
    birthDate: "",
    position: "",
    secondPosition: "",
    notes: "",
  };
}
