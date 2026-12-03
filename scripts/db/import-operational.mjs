import assert from "node:assert/strict";
import { connectDatabase, reportDatabaseError } from "./connection.mjs";
import { convertSettings, toRecords } from "./operational-codecs.mjs";

let sql;
try {
  const runId = process.argv[2];
  if (!runId || !/^[\da-f-]{36}$/i.test(runId))
    throw Object.assign(new Error(), { code: "IMPORT_RUN_REQUIRED" });
  sql = connectDatabase({ migration: true });
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  if (!spreadsheetId)
    throw Object.assign(new Error(), { code: "SHEETS_SOURCE_ID_REQUIRED" });
  console.log("Importación operativa: conectando a PostgreSQL.");

  await sql.begin(async (tx) => {
    console.log("Importación operativa: revisando lote y destino.");
    await tx`select pg_advisory_xact_lock(827415097)`;
    const [alreadyImported] =
      await tx`select run_id from club_app.imports where run_id=${runId}`;
    if (alreadyImported) {
      console.log("Este lote operativo ya fue importado. No se modificaron datos.");
      return;
    }
    const [run] = await tx`
      select id from club_private.import_runs
      where id=${runId} and completed_at is not null
    `;
    assert.ok(run, "El lote debe estar archivado y cotejado.");
    const [occupied] = await tx`select kind from club_app.records limit 1`;
    assert.equal(occupied, undefined, "El destino club_app.records ya contiene datos.");

    const entries = [
      ["settings", "Configuracion", "settings"],
      ["audit", "Auditoria", "audit"],
      ["logs", "Logs", "logs"],
      ["notifications", "Notificaciones", "notifications"],
      ["reminders", "Recordatorios", "reminders"],
      ["pushSubscriptions", "PushSubscriptions", "push-subscriptions"],
      ["fixtureOverrides", "FixtureAjustes", "fixture-overrides"],
      ["playerOfMatchVotes", "JugadorPartidoVotos", "player-of-match-votes"],
      ["playerOfMatchOverrides", "JugadorPartidoAjustes", "player-of-match-overrides"],
      ["equipmentAssignments", "Equipamiento", "equipment-assignments"],
    ];
    const counts = {};
    const skipped = {};

    for (const [codecName, title, kind] of entries) {
      const sources = await tx`
        select payload from club_private.source_sheets
        where run_id=${runId} and spreadsheet_id=${spreadsheetId} and title=${title}
      `;
      assert.ok(sources.length <= 1, `La fuente ${title} aparece duplicada.`);
      const rows = [];
      for (const grid of sources[0]?.payload.sheet.data ?? []) {
        for (const [offset, row] of (grid.rowData ?? []).entries()) {
          rows[(grid.startRow ?? 0) + offset] = (row.values ?? []).map(
            (cell) => cell.formattedValue ?? "",
          );
        }
      }
      const filled = rows.filter((row) => row?.some((value) => String(value).trim()));
      const parsed =
        codecName === "settings"
          ? convertSettings(filled)
          : toRecords(kind, filled);
      const normalized =
        codecName === "settings"
          ? [{ ...parsed, id: "club" }]
          : codecName === "playerOfMatchVotes"
            ? parsed.map((record) => ({
                ...record,
                id: `${record.matchId}:${record.voterUserId}`,
              }))
            : parsed;
      const ids = new Set();
      let duplicateIds = 0;
      for (const [index, record] of normalized.entries()) {
        if (!record.id)
          throw Object.assign(new Error(), { code: "OPERATIONAL_ID_MISSING" });
        const originalId = record.id;
        let candidate = originalId;
        let suffix = index + 1;
        while (ids.has(candidate)) {
          candidate = `${originalId}-duplicate-${suffix++}`;
          duplicateIds++;
        }
        record.id = candidate;
        ids.add(candidate);
      }
      if (normalized.length) {
        const values = normalized.map((record) => ({ id: record.id, data: record }));
        await tx`
          insert into club_app.records(kind,id,data)
          select ${kind}, item.id, item.data
          from jsonb_to_recordset(${tx.json(values)}) as item(id text, data jsonb)
        `;
      }
      const saved = await tx`
        select id,data from club_app.records where kind=${kind} order by id
      `;
      console.log(
        `Importación operativa: verificando ${kind} (${normalized.length}; duplicados renombrados: ${duplicateIds}).`,
      );
      assert.deepEqual(
        saved.map(({ id, data }) => ({ id, data })),
        normalized
          .map((record) => ({ id: record.id, data: JSON.parse(JSON.stringify(record)) }))
          .sort((a, b) => a.id.localeCompare(b.id)),
        `No coincide la verificación de ${kind}.`,
      );
      counts[kind] = saved.length;
      const sourceRecords = codecName === "settings" ? 1 : Math.max(0, filled.length - 1);
      const importedRecords = codecName === "settings" ? 1 : normalized.length;
      skipped[title] = Math.max(0, sourceRecords - importedRecords);
      console.log(`Importación operativa: ${kind} cotejado (${saved.length}).`);
    }

    await tx`insert into club_app.imports(run_id,counts) values (${runId},${tx.json({ counts, skipped })})`;
    console.log(
      JSON.stringify({
        result: "datos operativos importados y cotejados",
        counts,
        skipped,
      }),
    );
  });
} catch (error) {
  reportDatabaseError(error);
} finally {
  if (sql) await sql.end({ timeout: 5 });
}
