import { Navbar } from "@/components/layout/navbar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { AppSettingsProvider } from "@/components/providers/app-settings-provider";
import { NavigationLoadingProvider } from "@/components/providers/navigation-loading-provider";
import { GoogleAccountProvider } from "@/components/auth/google-account-provider";
import { googleAuthEnabled } from "@/lib/auth/google-config";
import type { AuthUser } from "@/types/auth";
import type { AppSettings } from "@/types/settings";

interface AppShellProps {
  children: React.ReactNode;
  settings: AppSettings;
  user: AuthUser;
}

export function AppShell({ children, settings, user }: AppShellProps) {
  return (
    <AppSettingsProvider initialSettings={settings}>
      <GoogleAccountProvider userId={user.id} enabled={googleAuthEnabled()}>
        <NavigationLoadingProvider delayMs={300}>
          <div className="bg-background min-h-dvh overflow-x-clip">
            <Sidebar
              user={user}
              className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:flex"
            />
            <div className="min-w-0 lg:pl-72">
              <Navbar user={user} />
              <div className="club-pages mx-auto w-full max-w-7xl min-w-0">
                {children}
              </div>
            </div>
            <MobileBottomNav user={user} />
          </div>
        </NavigationLoadingProvider>
      </GoogleAccountProvider>
    </AppSettingsProvider>
  );
}
