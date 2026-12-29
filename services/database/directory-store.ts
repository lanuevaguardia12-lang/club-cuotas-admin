import type { AccountProfileRecord } from "@/services/database/records/accounts/profile";
import type { TeamProfile } from "@/types/teams";
import type { PlayerDirectoryItem } from "@/types/players";
import "server-only";
import postgres from "postgres";
import { financialTransactionContext } from "@/services/database/transaction-context";

export function directoryDatabaseEnabled() {
  return process.env.DIRECTORY_DATA_SOURCE === "postgresql";
}

type DirectoryRecord = { id?: string; userId?: string; [key: string]: unknown };
type DirectoryEntries = {
  players: PlayerDirectoryItem;
  teams: TeamProfile;
  accounts: AccountProfileRecord;
};
type Kind = keyof DirectoryEntries;
let database: ReturnType<typeof postgres> | undefined;
export function directoryDatabase() {
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL.");
  return (database ??= postgres(process.env.DATABASE_URL, {
    // One connection per worker also avoids oversubscribing Supabase's pooler.
    // Nested financial reads share the active transaction through the context.
    max: 1,
    max_pipeline: 1,
    scheduler: false,
    queue_timeout: 15,
    query_timeout: 30,
    prepare: false,
    ssl: "require",
    connect_timeout: 15,
    idle_timeout: 20,
    connection: { statement_timeout: 30000 },
    onnotice: () => {},
  }));
}

// Each entity has its own private table and indexed identity. JSON retains the
// canonical application fields without changing their historic date semantics.
export class DirectoryStore {
  list<K extends Kind>(kind: K): Promise<DirectoryEntries[K][]>;
  async list(kind: Kind): Promise<DirectoryEntries[Kind][]> {
    const sql = (financialTransactionContext.getStore() ??
      directoryDatabase()) as unknown as ReturnType<typeof postgres>;

    if (kind === "accounts") {
      const rows =
        await sql`select data, public_member_number from club_directory.accounts order by id`;
      return rows.map((row) => ({
        ...(row.data as AccountProfileRecord),
        memberNumber: Number(row.public_member_number),
      }));
    }

    const rows = await sql`select data from ${sql(`club_directory.${kind}`)} order by id`;
    return rows.map((r) => r.data as DirectoryEntries[Kind]);
  }

  async mutate<K extends Kind>(
    kind: K,
    build: (records: DirectoryEntries[K][]) => object,
  ) {
    const sql = directoryDatabase();
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(827415093)`;
      const rows = await tx`select data from ${tx(`club_directory.${kind}`)} order by id`;
      const data = build(rows.map((r) => r.data as DirectoryEntries[K]));
      const record = data as DirectoryRecord;
      await tx`insert into ${tx(`club_directory.${kind}`)} (data) values (${tx.json(data as never)}) on conflict (id) do update set data=excluded.data`;
      if (!record.id && !record.userId) throw new Error("Identidad requerida.");
    });
  }

  async saveAccount(profile: AccountProfileRecord, createOnly = false) {
    if (createOnly) {
      const sql = directoryDatabase();
      await sql`insert into club_directory.accounts(data) values (${sql.json(profile as never)})`;
      return;
    }
    await this.mutate("accounts", () => profile);
  }

  async replacePlayers(players: PlayerDirectoryItem[]) {
    const sql = directoryDatabase();
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(827415093)`;
      await tx`delete from club_directory.players`;
      for (const player of players)
        await tx`insert into club_directory.players(data) values (${tx.json(player as never)})`;
    });
  }

  async deletePlayer(id: string) {
    const sql = directoryDatabase();
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(827415093)`;
      await tx`delete from club_directory.players where id=${id}`;
    });
  }
}
