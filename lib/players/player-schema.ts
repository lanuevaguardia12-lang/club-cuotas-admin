import { z } from "zod";
import { PREFERRED_FEET } from "@/lib/preferred-foot";
import { isPlayerPosition } from "@/lib/player-positions";
import {
  MAX_PROFILE_PHOTO_DATA_URL_LENGTH,
  PROFILE_PHOTO_DATA_URL_PATTERN,
} from "@/lib/profile-photo";

const position = z
  .string()
  .trim()
  .refine((value) => !value || isPlayerPosition(value), "Elegí una posición válida.")
  .optional();

export const playerSchema = z.object({
  id: z.string().trim().optional(),
  name: z.string().trim().min(2, "Ingresá nombre y apellido.").max(120),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email("Ingresá un email válido.").optional().or(z.literal("")),
  category: z.string().trim().max(80).optional(),
  dni: z.string().trim().max(20).optional(),
  preferredFoot: z.enum([...PREFERRED_FEET, ""]).optional(),
  jerseyNumber: z.string().trim().max(4).optional(),
  profilePhotoDataUrl: z
    .string()
    .trim()
    .max(MAX_PROFILE_PHOTO_DATA_URL_LENGTH, "La foto es demasiado grande.")
    .refine(
      (value) => !value || PROFILE_PHOTO_DATA_URL_PATTERN.test(value),
      "La foto debe ser una imagen válida.",
    )
    .optional(),
  birthDate: z.string().trim().max(20).optional(),
  position,
  secondPosition: position,
  notes: z.string().trim().max(500).optional(),
});

export type PlayerFormValues = z.infer<typeof playerSchema>;
