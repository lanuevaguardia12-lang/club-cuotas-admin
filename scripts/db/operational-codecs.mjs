const defaultSettings = {
  clubName: "La Nueva Guardia",
  logoUrl: "/brand/escudo-la-nueva-guardia.png",
  paymentAlias: "",
  whatsAppMessageTemplate: "",
  monthlyFee: 0,
  primaryColor: "#012f77",
  darkMode: false,
};

const normalize = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
const text = (record, ...keys) => {
  for (const key of keys) {
    const value = record[normalize(key)];
    if (value !== undefined && String(value).trim()) return String(value).trim();
  }
  return "";
};
const parseRows = (rows) => {
  if (rows.length < 2) return [];
  const headers = rows[0].map(normalize);
  return rows.slice(1).flatMap((row) => {
    if (!row?.some((value) => String(value ?? "").trim())) return [];
    return [Object.fromEntries(headers.map((header, i) => [header, row[i] ?? ""]))];
  });
};
const timestamp = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return new Date(0).toISOString();
  const latin = raw.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (latin) {
    const [, day, month, year, hour = "0", minute = "0", second = "0"] = latin;
    const date = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
    );
    return Number.isNaN(date.valueOf()) ? new Date(0).toISOString() : date.toISOString();
  }
  const date = new Date(raw);
  return Number.isNaN(date.valueOf()) ? new Date(0).toISOString() : date.toISOString();
};
const jsonObject = (value) => {
  try {
    const parsed = JSON.parse(String(value ?? "{}"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};
const splitList = (value) => [
  ...new Set(
    String(value ?? "")
      .split(/[\n,;|]+/)
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];
const maybeNumber = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return undefined;
  const parsed = Number(raw.replace(/\./g, "").replace(",", "."));
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : undefined;
};
const normalizePeriod = (value) => {
  const raw = String(value ?? "").trim();
  const iso = raw.match(/^(\d{4})[-/](\d{1,2})/);
  if (iso) return `${iso[1]}-${String(iso[2]).padStart(2, "0")}`;
  const local = raw.match(/^(\d{1,2})[-/](\d{4})$/);
  return local ? `${local[2]}-${String(local[1]).padStart(2, "0")}` : "";
};
const flag = (value, fallback = false) => {
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "si", "sí", "yes", "activo", "active"].includes(normalize(value));
};

export function convertSettings(rows) {
  const settings = { ...defaultSettings };
  const headers = (rows[0] ?? []).map(normalize);
  const keyIndex = headers.findIndex((item) =>
    ["key", "clave", "configuracion", "setting"].includes(item),
  );
  const valueIndex = headers.findIndex((item) =>
    ["value", "valor", "setting_value"].includes(item),
  );
  const pairs = new Map();
  if (keyIndex >= 0 && valueIndex >= 0) {
    for (const row of rows.slice(1)) pairs.set(normalize(row[keyIndex]), row[valueIndex]);
  } else {
    for (const row of rows) if (row?.length > 1) pairs.set(normalize(row[0]), row[1]);
  }
  const get = (...keys) => {
    for (const key of keys)
      if (pairs.has(normalize(key))) return pairs.get(normalize(key));
    return undefined;
  };
  settings.clubName = String(
    get("club_name", "nombre_club", "name", "nombre") ?? settings.clubName,
  ).trim();
  settings.logoUrl = String(
    get("logo_url", "logo", "club_logo") ?? settings.logoUrl,
  ).trim();
  settings.paymentAlias = String(
    get(
      "payment_alias",
      "alias",
      "alias_pago",
      "alias_de_pago",
      "bank_alias",
      "transfer_alias",
    ) ?? "",
  ).trim();
  settings.whatsAppMessageTemplate = String(
    get(
      "whatsapp_message_template",
      "mensaje_whatsapp",
      "whatsapp_message",
      "whatsapp_template",
      "recordatorio_whatsapp",
    ) ?? "",
  ).trim();
  const fee = Number(
    String(get("monthly_fee", "valor_cuota", "cuota", "fee") ?? "0")
      .replace(/[^\d,.-]/g, "")
      .replace(",", "."),
  );
  settings.monthlyFee = Number.isFinite(fee) && fee > 0 ? Math.round(fee) : 0;
  const color = String(
    get("primary_color", "color_principal", "brand_color") ?? "",
  ).trim();
  if (/^#[\da-f]{6}$/i.test(color)) settings.primaryColor = color.toLowerCase();
  settings.darkMode = flag(get("dark_mode", "modo_oscuro", "theme_dark"));
  return settings;
}

export function convertRecords(kind, rows) {
  return parseRows(rows)
    .map((r, index) => {
      const id = text(r, "id", `${kind}_id`) || `${kind}-${index + 1}`;
      if (kind === "audit") {
        const action = text(r, "action", "accion") || "system.error";
        return {
          id,
          timestamp: timestamp(text(r, "timestamp", "fecha", "created_at")),
          actor: {
            id: text(r, "actor_id", "user_id", "usuario_id") || "system",
            name: text(r, "actor_name", "user_name", "usuario") || "Sistema",
            role: text(r, "actor_role", "role", "rol") || "system",
          },
          action,
          entityType: text(r, "entity_type", "entidad", "entity") || "system",
          entityId: text(r, "entity_id", "entidad_id", "resource_id") || "-",
          summary: text(r, "summary", "resumen", "message", "mensaje") || action,
          metadata: jsonObject(text(r, "metadata", "meta", "context")),
        };
      }
      if (kind === "logs")
        return {
          id,
          timestamp: timestamp(text(r, "timestamp", "fecha", "created_at")),
          level: text(r, "level", "nivel") || "info",
          source: text(r, "source", "origen", "servicio") || "system",
          message: text(r, "message", "mensaje", "summary") || "-",
          context: jsonObject(text(r, "context", "metadata", "meta")),
        };
      if (kind === "notifications") {
        const notificationId = text(r, "id", "notification_id");
        const createdAt = text(r, "created_at", "fecha", "timestamp");
        const title = text(r, "title", "titulo");
        const message = text(r, "message", "mensaje", "description");
        if (
          notificationId === "id" &&
          (createdAt === "created_at" || title === "title" || message === "message")
        )
          return null;
        return {
          id,
          createdAt: timestamp(createdAt),
          title: title || "Notificación",
          message: message || "-",
          type: text(r, "type", "tipo") || "info",
          status: text(r, "status", "estado") || "unread",
          targetRole: text(r, "target_role", "rol", "audience") || "all",
          targetUserId: text(r, "target_user_id", "user_id", "usuario_id") || undefined,
          targetPlayerId:
            text(r, "target_player_id", "player_id", "jugador_id") || undefined,
          referenceId: text(r, "reference_id", "referencia_id", "entity_id") || undefined,
          url: text(r, "url", "href", "link") || undefined,
          readAt: text(r, "read_at", "leido_el")
            ? timestamp(text(r, "read_at", "leido_el"))
            : undefined,
          deliveryAttempts: Number(text(r, "delivery_attempts", "intentos_entrega")) || 0,
          deliveryError: text(r, "delivery_error", "error_entrega") || undefined,
          deliveryStatus: text(r, "delivery_status", "estado_entrega") || "created",
          matchId: text(r, "match_id", "partido_id") || undefined,
          matchLabel: text(r, "match_label", "partido") || undefined,
          notificationKind: text(r, "notification_kind", "tipo_notificacion") || "other",
          period: normalizePeriod(text(r, "period", "periodo", "mes")) || undefined,
          recipientName:
            text(r, "recipient_name", "destinatario", "jugador") || undefined,
          recipientPlayerId:
            text(r, "recipient_player_id", "destinatario_jugador_id") || undefined,
          recipientUserId:
            text(r, "recipient_user_id", "destinatario_usuario_id") || undefined,
        };
      }
      if (kind === "reminders")
        return {
          id,
          createdAt: timestamp(text(r, "created_at", "fecha", "timestamp")),
          scheduledFor: timestamp(text(r, "scheduled_for", "programado_para")),
          period:
            normalizePeriod(text(r, "period", "periodo", "mes")) ||
            new Date().toISOString().slice(0, 7),
          playerId: text(r, "player_id", "jugador_id", "id_jugador") || "-",
          playerName: text(r, "player_name", "jugador", "nombre") || "-",
          phone: text(r, "phone", "telefono", "whatsapp") || "-",
          paymentStatus: text(r, "payment_status", "estado_pago", "estado") || "pending",
          message: text(r, "message", "mensaje") || "-",
          status: text(r, "status", "estado_recordatorio") || "queued",
          sentAt: text(r, "sent_at", "enviado_el")
            ? timestamp(text(r, "sent_at", "enviado_el"))
            : undefined,
          error: text(r, "error", "motivo_error") || undefined,
        };
      if (kind === "push-subscriptions") {
        const endpoint = text(r, "endpoint");
        const p256dh = text(r, "p256dh", "public_key");
        const auth = text(r, "auth", "auth_secret");
        const userId = text(r, "user_id", "usuario_id");
        if (!endpoint || !p256dh || !auth || !userId) return null;
        return {
          id,
          userId,
          playerId: text(r, "player_id", "jugador_id") || undefined,
          endpoint,
          keys: { auth, p256dh },
          userAgent: text(r, "user_agent", "navegador") || undefined,
          active: flag(text(r, "activo", "active"), true),
          createdAt: timestamp(text(r, "creado_en", "created_at", "created")),
          updatedAt: timestamp(
            text(r, "actualizado_en", "updated_at", "updated", "modificado"),
          ),
        };
      }
      if (kind === "fixture-overrides") {
        const matchId = text(r, "match_id", "partido_id", "id");
        const dateTime = text(r, "fecha_hora", "datetime", "date_time", "fecha");
        if (!matchId || !dateTime) return null;
        return {
          id: matchId,
          matchId,
          dateTime: timestamp(dateTime),
          convokedPlayerNames: splitList(
            text(
              r,
              "convocados",
              "jugadores_convocados",
              "convoked_players",
              "convoked_player_names",
            ),
          ),
          goalScorers: splitList(text(r, "goleadores_lng", "goleadores", "goal_scorers")),
          localScore: maybeNumber(
            text(r, "goles_local", "local_score", "resultado_local"),
          ),
          visitorScore: maybeNumber(
            text(r, "goles_visitante", "visitor_score", "resultado_visitante"),
          ),
          localPenaltyScore: maybeNumber(
            text(
              r,
              "penales_local",
              "local_penalty_score",
              "local_penalties",
              "penales_lng",
            ),
          ),
          visitorPenaltyScore: maybeNumber(
            text(
              r,
              "penales_visitante",
              "visitor_penalty_score",
              "visitor_penalties",
              "penales_rival",
            ),
          ),
          updatedAt: timestamp(text(r, "actualizado_en", "updated_at", "timestamp")),
          updatedByName: text(r, "actualizado_por", "updated_by", "usuario"),
          updatedByUserId: text(
            r,
            "actualizado_por_user_id",
            "updated_by_user_id",
            "user_id",
          ),
        };
      }
      if (kind === "player-of-match-votes") {
        const matchId = text(r, "partido_id", "match_id");
        const voterUserId = text(r, "votante_user_id", "user_id", "usuario_id");
        const firstVotePlayerName = text(
          r,
          "primer_voto_jugador",
          "primer_voto",
          "first_vote_player_name",
        );
        const secondVotePlayerName = text(
          r,
          "segundo_voto_jugador",
          "segundo_voto",
          "second_vote_player_name",
        );
        if (!matchId || !voterUserId || !firstVotePlayerName || !secondVotePlayerName)
          return null;
        return {
          id: `${matchId}:${voterUserId}`,
          matchId,
          matchDate: text(r, "fecha_partido", "match_date"),
          rival: text(r, "rival", "oponente", "contrario"),
          voterUserId,
          voterPlayerId:
            text(r, "votante_player_id", "votante_jugador_id", "player_id") || undefined,
          voterRole: text(r, "votante_rol", "voter_role", "role", "rol") || "player",
          voterName: text(r, "votante_nombre", "votante", "user_name"),
          firstVotePlayerName,
          secondVotePlayerName,
          createdAt: timestamp(text(r, "creado_en", "created_at", "timestamp")),
        };
      }
      if (kind === "player-of-match-overrides") {
        const matchId = text(r, "partido_id", "match_id");
        const rival = text(r, "rival", "oponente", "contrario");
        const date = text(r, "fecha", "date", "dia");
        const players = splitList(text(r, "jugadores", "players", "participantes"));
        if (!matchId || !rival || !date || !players.length) return null;
        return {
          id: matchId,
          matchId,
          date: timestamp(date),
          rival,
          sourceType: "friendly",
          players,
          updatedByUserId: text(
            r,
            "actualizado_por_user_id",
            "updated_by_user_id",
            "user_id",
          ),
          updatedByName: text(r, "actualizado_por", "updated_by", "usuario"),
          updatedAt: timestamp(text(r, "actualizado_en", "updated_at", "timestamp")),
        };
      }
      if (kind === "equipment-assignments") {
        const playerId = text(
          r,
          "jugador_id",
          "player_id",
          "id_jugador",
          "recipient_player_id",
        );
        const playerName = text(r, "jugador", "player", "player_name", "nombre");
        if (!playerId && !playerName) return null;
        const equipment = normalize(text(r, "tipo", "type", "equipment_type", "item"));
        const equipmentType =
          equipment.includes("shirt") || equipment.includes("camis") ? "shirt" : "balls";
        const createdAt = timestamp(text(r, "creado_en", "created_at"));
        return {
          id,
          assignedAt: timestamp(text(r, "fecha", "assigned_at", "date") || createdAt),
          createdAt,
          createdByName: text(r, "asignado_por", "created_by_name", "usuario"),
          createdByUserId: text(
            r,
            "asignado_por_user_id",
            "created_by_user_id",
            "user_id",
          ),
          equipmentType,
          matchDate: text(r, "fecha_partido", "match_date") || undefined,
          matchId: text(r, "partido_id", "match_id") || undefined,
          matchLabel: text(r, "partido", "match_label") || undefined,
          notes: text(r, "notas", "notes", "observaciones") || undefined,
          playerId,
          playerName: playerName || playerId,
        };
      }
      return null;
    })
    .filter(Boolean);
}

export function toRecords(kind, rows) {
  return convertRecords(kind, rows);
}
