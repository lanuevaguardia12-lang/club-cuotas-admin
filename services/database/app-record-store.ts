import "server-only";

import { directoryDatabase } from "@/services/database/directory-store";

export class AppRecordStore {
  async list<T>(kind: string): Promise<T[]> {
    const rows = await directoryDatabase()<{ data: T }[]>`
      select data from club_app.records where kind = ${kind} order by sequence
    `;
    return rows.map(({ data }) => data);
  }

  async find<T>(kind: string, id: string): Promise<T | null> {
    const [row] = await directoryDatabase()<{ data: T }[]>`
      select data from club_app.records where kind = ${kind} and id = ${id}
    `;
    return row?.data ?? null;
  }

  async save(kind: string, id: string, data: object): Promise<void> {
    const sql = directoryDatabase();
    await sql`
      insert into club_app.records(kind, id, data)
      values (${kind}, ${id}, ${sql.json(data as never)})
      on conflict (kind, id) do update
      set data = excluded.data, updated_at = now()
    `;
  }

  async insert(kind: string, id: string, data: object): Promise<void> {
    const sql = directoryDatabase();
    await sql`
      insert into club_app.records(kind, id, data)
      values (${kind}, ${id}, ${sql.json(data as never)})
    `;
  }

  async saveMany<T extends { id: string }>(kind: string, records: T[]): Promise<void> {
    const sql = directoryDatabase();
    await sql.begin(async (tx) => {
      for (const record of records) {
        await tx`
          insert into club_app.records(kind, id, data)
          values (${kind}, ${record.id}, ${tx.json(record as never)})
          on conflict (kind, id) do update
          set data = excluded.data, updated_at = now()
        `;
      }
    });
  }

  async remove(kind: string, id: string): Promise<void> {
    await directoryDatabase()`delete from club_app.records where kind = ${kind} and id = ${id}`;
  }

  async removeMany(kind: string, ids: string[]): Promise<void> {
    if (!ids.length) return;
    const sql = directoryDatabase();
    await sql`delete from club_app.records where kind = ${kind} and id in ${sql(ids)}`;
  }
}
