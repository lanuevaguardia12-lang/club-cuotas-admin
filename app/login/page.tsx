import type { Metadata } from "next";

import { BrandMark } from "@/components/brand/brand-mark";
import { LoginForm } from "@/components/auth/login-form";
import { appConfig } from "@/lib/env";
import { GoogleButton } from "@/components/auth/google-button";
import { googleAuthEnabled } from "@/lib/auth/google-config";
import { GOOGLE_MESSAGES } from "@/lib/auth/google-messages";
import { getSafeRedirectPath } from "@/lib/auth/redirects";

export const metadata: Metadata = {
  title: "Login",
};

interface LoginPageProps {
  searchParams: Promise<{
    redirectTo?: string;
    google?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="club-login grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <BrandMark className="size-20 rounded-full" />
          <p className="text-sm font-bold">{appConfig.name}</p>
          <h1>Iniciar sesión</h1>
        </div>
        <section className="club-card-enter border-border bg-card text-card-foreground rounded-3xl border p-5 shadow-xl sm:p-7">
          {params.google && GOOGLE_MESSAGES[params.google] ? (
            <p role="status" className="mb-4 rounded-md border p-3 text-sm">
              {GOOGLE_MESSAGES[params.google]}
            </p>
          ) : null}
          {googleAuthEnabled() ? (
            <div className="mb-5 grid gap-4">
              <GoogleButton
                mode="login"
                redirectTo={getSafeRedirectPath(params.redirectTo)}
              />
              <p className="text-muted-foreground text-center text-xs">
                O ingresá con tu usuario y contraseña
              </p>
            </div>
          ) : null}
          <LoginForm redirectTo={params.redirectTo} />
        </section>
      </div>
    </main>
  );
}
