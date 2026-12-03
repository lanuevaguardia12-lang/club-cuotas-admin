import "server-only";

import { cache } from "react";

import { DatabaseService } from "@/services/DatabaseService";
import type { IDataService } from "@/services/IDataService";

export const getDataService = cache((): IDataService => {
  return new DatabaseService();
});
