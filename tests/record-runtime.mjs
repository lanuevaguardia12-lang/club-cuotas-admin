import { createRuntime } from "./runtime.mjs";
import { decodeArchive } from "../scripts/db/decode-archive.mjs";
import { AsyncLocalStorage } from "node:async_hooks";

export function recordRuntime(rows = {}, extraMocks = {}) {
  const records = decodeArchive(
    rows,
    createRuntime().load("services/database/record-codecs.ts"),
  );
  const listsRead = [];
  const calls = { reads: 0, writes: 0, active: 0, maxActive: 0 };
  const tx = new AsyncLocalStorage();
  let queue = Promise.resolve(),
    readError,
    writeError;
  class Store {
    async list(kind = "matches") {
      listsRead.push(kind);
      calls.reads++;
      calls.maxActive = Math.max(calls.maxActive, ++calls.active);
      await Promise.resolve();
      calls.active--;
      if (readError) throw readError;
      return structuredClone(records[kind] ?? []);
    }
    async find(kind, id) {
      return (await this.list(kind)).find((x) => x.id === id) ?? null;
    }
    async save(kind, id, data) {
      if (writeError && kind === "benefits") throw writeError;
      calls.writes++;
      const item = data ?? id,
        key = data ? id : (item.id ?? item.userId);
      const items = (records[kind] ??= []);
      const index = items.findIndex((x) => (x.id ?? x.userId) === key);
      if (index < 0) items.push(structuredClone(item));
      else items[index] = structuredClone(item);
    }
    async saveMany(kind, items) {
      for (const item of items) await this.save(kind, item);
    }
    async saveAccount(item) {
      await this.save("accounts", item);
    }
    async replace(kind, items) {
      records[kind] = structuredClone(items);
    }
    async source() {
      return records.expenses;
    }
  }
  const runtime = createRuntime({
    mocks: {
      "@/services/database/matches-store": {
        MatchesStore: Store,
        matchesDatabaseEnabled: () => true,
      },
      "@/services/database/directory-store": {
        DirectoryStore: Store,
        directoryDatabaseEnabled: () => true,
      },
      "@/services/database/app-record-store": { AppRecordStore: Store },
      "@/services/database/payment-quote-store": {
        PaymentQuoteStore: class {
          async read() {
            return structuredClone(records);
          }
        },
      },
      "@/services/database/finance-store": {
        FinanceStore: Store,
        financeDatabaseEnabled: () => true,
        inFinanceTransaction: () => !!tx.getStore(),
        financeTransaction(work) {
          const result = queue.then(() =>
            tx.run(true, async () => {
              const before = structuredClone(records);
              try {
                return await work();
              } catch (error) {
                for (const key of Object.keys(records)) delete records[key];
                Object.assign(records, before);
                throw error;
              }
            }),
          );
          queue = result.catch(() => {});
          return result;
        },
      },
      ...extraMocks,
    },
  });
  const { ClubOperations } = runtime.load("services/database/club-operations.ts");
  return {
    runtime,
    records,
    calls,
    listsRead,
    createFacade() {
      const flags = [
        "DIRECTORY_DATA_SOURCE",
        "FINANCE_DATA_SOURCE",
        "MATCHES_DATA_SOURCE",
      ];
      const previous = flags.map((key) => process.env[key]);
      try {
        for (const key of flags) process.env[key] = "postgresql";
        const { DatabaseService } = runtime.load("services/DatabaseService.ts");
        return new DatabaseService();
      } finally {
        flags.forEach((key, index) => {
          if (previous[index] === undefined) delete process.env[key];
          else process.env[key] = previous[index];
        });
      }
    },
    ClubOperations,
    service: new ClubOperations(),
    failReads(error) {
      readError = error;
    },
    failWrites(error) {
      writeError = error;
    },
  };
}
