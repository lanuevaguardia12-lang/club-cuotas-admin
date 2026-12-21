import { normalizeTeamProfileKey } from "@/lib/team-profiles";
import { DirectoryStore } from "@/services/database/directory-store";
import { invalidateTeamsCache } from "@/services/database/records/shared/cache";
import { normalizeTeamProfileInput } from "@/services/database/teams/normalize-team-input";
import type { UpsertTeamProfileInput } from "@/types/teams";

/** Match by ID first. Only new entries may reuse the normalized official name. */
export async function upsertTeamProfile(input: UpsertTeamProfileInput): Promise<void> {
  const nameKey = normalizeTeamProfileKey(input.name);
  await new DirectoryStore().mutate("teams", (records) => {
    const existing = records.find((team) =>
      input.id ? team.id === input.id : normalizeTeamProfileKey(team.name) === nameKey,
    );
    return normalizeTeamProfileInput(
      input,
      new Date().toISOString(),
      input.id || existing?.id,
      existing,
    );
  });
  invalidateTeamsCache();
}
