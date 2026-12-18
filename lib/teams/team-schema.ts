import { z } from "zod";
import { TEAM_SHORT_NAME_MAX_LENGTH } from "@/lib/team-profiles";
import {
  MAX_PROFILE_PHOTO_DATA_URL_LENGTH,
  PROFILE_PHOTO_DATA_URL_PATTERN,
} from "@/lib/profile-photo";

export const teamSchema = z.object({
  crestDataUrl: z
    .string()
    .trim()
    .max(MAX_PROFILE_PHOTO_DATA_URL_LENGTH, "El escudo es demasiado grande.")
    .refine(
      (value) => !value || PROFILE_PHOTO_DATA_URL_PATTERN.test(value),
      "El escudo debe ser una imagen valida.",
    )
    .optional(),
  crestOffsetX: z.coerce.number().min(-50).max(50),
  crestOffsetY: z.coerce.number().min(-50).max(50),
  crestZoom: z.coerce.number().min(0.7).max(2.6),
  id: z.string().trim().optional(),
  name: z.string().trim().min(2, "Ingresa el nombre del equipo.").max(120),
  shortName: z
    .string()
    .trim()
    .min(2, "Ingresa un nombre corto.")
    .max(TEAM_SHORT_NAME_MAX_LENGTH, `Maximo ${TEAM_SHORT_NAME_MAX_LENGTH} caracteres.`),
});

export type TeamFormInputValues = z.input<typeof teamSchema>;
export type TeamFormValues = z.output<typeof teamSchema>;

// Previously saved profiles and partial updates may omit the positioning controls.
export const teamProfileSchema = teamSchema.partial({
  crestOffsetX: true,
  crestOffsetY: true,
  crestZoom: true,
});
