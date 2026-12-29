import { sportsPortrait } from "@/lib/players/sports-portrait";
import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { PlayerSportsCard } from "@/components/players/sports/player-sports-card";
import { AccountContent } from "@/components/account/account-content";
import { GoogleAccountCard } from "@/components/auth/google-account-provider";
import { LOGIN_PATH } from "@/lib/auth/constants";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import type { AccountProfileData } from "@/types/account";
import type { AuthUser } from "@/types/auth";

export const dynamic = "force-dynamic";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ google?: string; section?: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect(LOGIN_PATH);
  }

  const data = await loadAccountProfile(user);
  const params = await searchParams;
  const isPersonalSection = params.section === "personal";
  const player =
    !isPersonalSection && user.role === "player" ? data.profile.player : undefined;

  return (
    <main className={player ? "grid min-w-0 gap-4" : "grid gap-6"}>
      {player ? (
        <PlayerSportsCard
          personal
          name={player.name}
          sports={Promise.resolve({
            jerseyNumber: player.jerseyNumber,
            position: player.position,
            preferredFoot: player.preferredFoot,
            photo: sportsPortrait(player.id, data.profile.profilePhotoDataUrl),
            played: player.attendance.totalMatches
              ? player.attendance.attendedMatches
              : undefined,
            goals: player.goals,
            mvps: player.mvpWins,
            bestStreak: player.attendance.totalMatches
              ? player.attendance.bestStreak
              : undefined,
            currentStreak: player.attendance.totalMatches
              ? player.attendance.currentStreak
              : undefined,
          })}
        />
      ) : (
        <SectionHeader
          eyebrow="Cuenta"
          title={isPersonalSection ? "Información personal" : "Mi perfil"}
          status={isPersonalSection ? undefined : data.source.status}
          description={
            isPersonalSection
              ? "Editá tus datos de contacto y acceso."
              : "Tus datos personales y tu cuenta del club."
          }
        />
      )}

      {data.source.status === "error" ? (
        <div className="rounded-md border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-950 dark:border-yellow-500/40 dark:bg-yellow-500/10 dark:text-yellow-100">
          <p className="font-semibold">No pudimos cargar algunos datos del perfil.</p>
          <p className="text-muted-foreground mt-1">
            Podés seguir usando la app. Revisá la hoja de usuarios si falta la foto o
            algún dato personal.
          </p>
          {data.source.message ? (
            <p className="text-muted-foreground mt-2 text-xs break-words">
              Detalle: {data.source.message}
            </p>
          ) : null}
        </div>
      ) : null}

      {!isPersonalSection && !player ? (
        <GoogleAccountCard outcome={params.google} />
      ) : null}
      <AccountContent
        profile={data.profile}
        view={isPersonalSection ? "personal" : "summary"}
      />
      {player ? <GoogleAccountCard outcome={params.google} /> : null}
    </main>
  );
}

async function loadAccountProfile(user: AuthUser): Promise<AccountProfileData> {
  try {
    return await getDataService().getAccountProfile(user);
  } catch (error) {
    return {
      profile: {
        userId: user.id,
        username: user.username,
        role: user.role,
        playerId: user.playerId,
        name: user.name,
        birthDate: "",
        email: "",
        phone: "",
        profilePhotoDataUrl: "",
        updatedAt: "",
        passwordUpdatedAt: "",
      },
      source: {
        provider: getFallbackProvider(),
        status: "error",
        message: getAccountProfileErrorMessage(error),
        cachedAt: new Date().toISOString(),
        revalidateSeconds: 0,
      },
    };
  }
}

function getFallbackProvider() {
  return "postgresql" as const;
}

function getAccountProfileErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "No se pudo abrir el perfil.";
}
