// Decode rows from a completed archive using the same conventions as the importers.
export function decodeArchive(
  rows,
  {
    directoryCodec,
    financeCodec,
    financeImport,
    matchesCodec,
    mapRowsToFundraisingBenefits,
  },
) {
  const result = {};
  const directory = {
    players: "Jugadores",
    teams: "Equipos",
    accounts: "CuentasUsuario",
  };
  for (const [kind, title] of Object.entries(directory))
    result[kind] = directoryCodec[kind].parse(rows[title] ?? []);
  const finance = {
    costs: "CalculadoraCostos",
    actuals: "CalculadoraReales",
    player_statuses: "CalculadoraJugadores",
    cash_flow: "CashFlow",
    refund_policy: "Politica devoluciones",
    payments: "Pagos",
    fees: "Cuotas",
  };
  for (const [kind, title] of Object.entries(finance))
    result[kind] = financeCodec[kind].parse(rows[title] ?? []);
  result.fees = financeImport.mergeFeeRecords(
    result.fees,
    financeImport.mapFormResponsesToPaidFees(
      financeImport.mapRowsToPlayers(rows.Jugadores ?? []),
      rows["Respuestas de formulario"] ?? rows["Respuestas de formulario 1"] ?? [],
    ),
  );
  result.benefits = mapRowsToFundraisingBenefits(rows.RecaudacionBeneficios ?? []);
  result.matches = matchesCodec.parse(rows["Partidos jugados formulario"] ?? []);
  result.player_expenses = [];
  result.expenses = rows["Gastos nueva guardia"] ?? [];
  return result;
}
