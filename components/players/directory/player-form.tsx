import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { UseFormReturn } from "react-hook-form";
import type { PlayerFormValues } from "@/lib/players/player-schema";
import { Save, Plus, X } from "lucide-react";
import { PREFERRED_FEET } from "@/lib/preferred-foot";
import { PLAYER_POSITIONS } from "@/lib/player-positions";
import { PlayerPhotoField } from "./player-photo-field";

export function PlayerForm({
  form,
  canWrite,
  editingId,
  message,
  setMessage,
  setLoadingMessage,
  onSubmit,
  handleCancelEdit,
}: {
  form: UseFormReturn<PlayerFormValues>;
  canWrite: boolean;
  editingId: string;
  message: string;
  setMessage: (message: string) => void;
  setLoadingMessage: (message: string) => void;
  onSubmit: (values: PlayerFormValues) => Promise<void>;
  handleCancelEdit: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{editingId ? "Editar jugador" : "Nuevo jugador"}</CardTitle>
        <p className="text-muted-foreground text-sm">
          Esta información alimenta la calculadora de cuota.
        </p>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
          <input type="hidden" {...register("id")} />
          <PlayerPhotoField
            form={form}
            canWrite={canWrite}
            setMessage={setMessage}
            setLoadingMessage={setLoadingMessage}
          />
          <Field label="Nombre y apellido" error={errors.name?.message}>
            <input
              {...register("name")}
              disabled={!canWrite}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </Field>

          <Field label="Teléfono" error={errors.phone?.message}>
            <input
              {...register("phone")}
              disabled={!canWrite}
              inputMode="tel"
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </Field>

          <Field label="Email" error={errors.email?.message}>
            <input
              {...register("email")}
              disabled={!canWrite}
              inputMode="email"
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </Field>

          <Field label="Categoría" error={errors.category?.message}>
            <input
              {...register("category")}
              disabled={!canWrite}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </Field>

          <Field label="DNI" error={errors.dni?.message}>
            <input
              {...register("dni")}
              disabled={!canWrite}
              inputMode="numeric"
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </Field>

          <Field label="Número de camiseta" error={errors.jerseyNumber?.message}>
            <input
              {...register("jerseyNumber")}
              disabled={!canWrite}
              inputMode="numeric"
              maxLength={4}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </Field>

          <Field label="Fecha de nacimiento" error={errors.birthDate?.message}>
            <input
              {...register("birthDate")}
              disabled={!canWrite}
              type="date"
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </Field>

          <Field label="Pie hábil" error={errors.preferredFoot?.message}>
            <select
              {...register("preferredFoot")}
              disabled={!canWrite}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            >
              <option value="">Sin especificar</option>
              {PREFERRED_FEET.map((foot) => (
                <option key={foot} value={foot}>
                  {foot}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Posición" error={errors.position?.message}>
            <select
              {...register("position")}
              disabled={!canWrite}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            >
              <option value="">Sin posición</option>
              {PLAYER_POSITIONS.map((position) => (
                <option key={position} value={position}>
                  {position}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Segunda posición" error={errors.secondPosition?.message}>
            <select
              {...register("secondPosition")}
              disabled={!canWrite}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            >
              <option value="">Sin segunda posición</option>
              {PLAYER_POSITIONS.map((position) => (
                <option key={position} value={position}>
                  {position}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Observaciones" error={errors.notes?.message}>
            <textarea
              {...register("notes")}
              disabled={!canWrite}
              rows={3}
              className="border-input bg-background focus:ring-ring rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
            />
          </Field>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button type="submit" disabled={!canWrite || isSubmitting}>
              {editingId ? <Save /> : <Plus />}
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
