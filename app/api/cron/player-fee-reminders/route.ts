import { NextRequest, NextResponse } from "next/server";
import { sendPendingFeePushNotifications } from "@/lib/notifications/fees/send-pending";
import { systemAuditActor, userToAuditActor } from "@/lib/audit";
import { getArgentinaCurrentPeriod } from "@/lib/notifications/date";
import { getCurrentUser } from "@/lib/auth/session";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const expected = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!expected || authorization !== `Bearer ${expected}`) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  return NextResponse.json(
    await sendPendingFeePushNotifications({
      actor: systemAuditActor,
      period: getArgentinaCurrentPeriod(),
      trigger: "cron",
    }),
  );
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  if (user.role !== "admin") {
    return NextResponse.json(
      { message: "Solo un administrador puede enviar notificaciones masivas." },
      { status: 403 },
    );
  }

  const body = (await request.json().catch(() => ({}))) as { period?: unknown };
  const period =
    typeof body.period === "string" && /^\d{4}-\d{2}$/.test(body.period)
      ? body.period
      : getArgentinaCurrentPeriod();

  return NextResponse.json(
    await sendPendingFeePushNotifications({
      actor: userToAuditActor(user),
      period,
      trigger: "manual",
    }),
  );
}
