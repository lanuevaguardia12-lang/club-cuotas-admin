import "server-only";
import { DataServiceError } from "@/services/data-service-error";

export function normalizeDatabaseError(error: unknown) {
  if (error instanceof DataServiceError) {
    return error;
  }

  return new DataServiceError(
    "No se pudieron obtener datos desde PostgreSQL.",
    "DATABASE_ERROR",
    error,
  );
}
