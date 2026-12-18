"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { TeamForm } from "./team-form";
import { TeamResults } from "./team-results";
import {
  teamSchema,
  type TeamFormInputValues,
  type TeamFormValues,
} from "@/lib/teams/team-schema";
import type { TeamListItem } from "@/lib/teams/merge-team-profiles";
import { DEFAULT_TEAM_CREST_FIT } from "@/lib/team-profiles";
import type { TeamsData } from "@/types/teams";
import { Card, CardContent } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { saveTeamProfile } from "@/app/(dashboard)/teams/actions";
import { LoadingModal } from "@/components/ui/loading-modal";
interface TeamDirectoryContentProps {
  data: TeamsData;
  detectedTeamNames: string[];
}

export function TeamDirectoryContent({
  data,
  detectedTeamNames,
}: TeamDirectoryContentProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState("");
  const [loadingMessage, setLoadingMessage] = useState("");
  const [message, setMessage] = useState("");
  const form = useForm<TeamFormInputValues, unknown, TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: getDefaultValues(),
  });
  const { reset } = form;
  async function onSubmit(values: TeamFormValues) {
    setMessage("");
    setLoadingMessage(values.id ? "Actualizando equipo..." : "Guardando equipo...");

    try {
      await saveTeamProfile(values);
      reset(getDefaultValues());
      setEditingId("");
      setMessage(values.id ? "Equipo actualizado" : "Equipo guardado");
      router.refresh();
      window.setTimeout(() => setMessage(""), 2400);
    } finally {
      setLoadingMessage("");
    }
  }

  function handleEdit(team: TeamListItem) {
    setEditingId(team.id);
    reset({
      crestDataUrl: team.crestDataUrl,
      crestOffsetX: team.crestOffsetX,
      crestOffsetY: team.crestOffsetY,
      crestZoom: team.crestZoom,
      id: team.id,
      name: team.name,
      shortName: team.shortName,
    });
  }

  function handleCancelEdit() {
    setEditingId("");
    reset(getDefaultValues());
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

      <div className="grid gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
        <TeamForm
          form={form}
          detectedTeamNames={detectedTeamNames}
          editingId={editingId}
          message={message}
          setMessage={setMessage}
          setLoadingMessage={setLoadingMessage}
          onSubmit={onSubmit}
          handleCancelEdit={handleCancelEdit}
        />
        <TeamResults
          savedTeams={data.teams}
          detectedTeamNames={detectedTeamNames}
          handleEdit={handleEdit}
        />
      </div>
    </section>
  );
}

function getDefaultValues(): TeamFormValues {
  return {
    crestDataUrl: "",
    crestOffsetX: DEFAULT_TEAM_CREST_FIT.offsetX,
    crestOffsetY: DEFAULT_TEAM_CREST_FIT.offsetY,
    crestZoom: DEFAULT_TEAM_CREST_FIT.zoom,
    id: "",
    name: "",
    shortName: "",
  };
}
