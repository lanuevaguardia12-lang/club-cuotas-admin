import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { UseFormReturn } from "react-hook-form";
import type { TeamFormInputValues, TeamFormValues } from "@/lib/teams/team-schema";
import { Save, X } from "lucide-react";
import type { ReactNode } from "react";
import { useWatch } from "react-hook-form";
import { getDefaultTeamShortName, TEAM_SHORT_NAME_MAX_LENGTH } from "@/lib/team-profiles";
import { TeamCrestField } from "./team-crest-field";

export function TeamForm({
  form,
  detectedTeamNames,
  editingId,
  message,
  setMessage,
  setLoadingMessage,
  onSubmit,
  handleCancelEdit,
}: {
  form: UseFormReturn<TeamFormInputValues, unknown, TeamFormValues>;
  detectedTeamNames: string[];
  editingId: string;
  message: string;
  setMessage: (text: string) => void;
  setLoadingMessage: (text: string) => void;
  onSubmit: (values: TeamFormValues) => Promise<void>;
  handleCancelEdit: () => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = form;
  const watchedShortName = useWatch({ control: form.control, name: "shortName" }) ?? "";
  const nameField = register("name");

  function fillShortNameFromOfficialName(name: string) {
    if (!name || watchedShortName) {
      return;
    }

    setValue("shortName", getDefaultTeamShortName(name), {
      shouldDirty: true,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{editingId ? "Editar equipo" : "Nuevo equipo"}</CardTitle>
        <p className="text-muted-foreground text-sm">
          Escudo y nombre corto para fixture, home y placas.
        </p>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
          <input type="hidden" {...register("id")} />
          <TeamCrestField
            form={form}
            setMessage={setMessage}
            setLoadingMessage={setLoadingMessage}
          />

          <Field label="Nombre oficial" error={errors.name?.message}>
            <input
              {...nameField}
              list="detected-teams"
              onBlur={(event) => {
                nameField.onBlur(event);
                fillShortNameFromOfficialName(event.currentTarget.value);
              }}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
            <datalist id="detected-teams">
              {detectedTeamNames.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </Field>

          <Field label="Nombre corto" error={errors.shortName?.message}>
            <div className="grid gap-1">
              <input
                {...register("shortName")}
                maxLength={TEAM_SHORT_NAME_MAX_LENGTH}
                className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
              <span className="text-muted-foreground text-xs">
                {watchedShortName.length}/{TEAM_SHORT_NAME_MAX_LENGTH}
              </span>
            </div>
          </Field>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button type="submit" disabled={isSubmitting}>
              <Save />
              {editingId ? "Actualizar" : "Guardar"}
            </Button>
            {editingId ? (
              <Button type="button" variant="outline" onClick={handleCancelEdit}>
                <X />
                Cancelar
              </Button>
            ) : null}
            {message ? (
              <span className="text-primary text-sm font-medium">{message}</span>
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
  children: ReactNode;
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
