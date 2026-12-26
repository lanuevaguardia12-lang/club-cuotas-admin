import { hasPermission } from "@/lib/auth/roles";
import type { AuthUser } from "@/types/auth";
import type { NavigationItem } from "@/types/navigation";

export const navigationItems: NavigationItem[] = [
  {
    label: "Home",
    href: "/",
    icon: "dashboard",
    permission: "dashboard:read",
  },
  {
    label: "Mi perfil",
    href: "/account",
    icon: "account",
    permission: "account:manage",
  },
  {
    label: "Mi cuota",
    href: "/mi-cuota",
    icon: "myFee",
    permission: "player:self:read",
  },
  {
    label: "MVP",
    href: "/player-of-match",
    icon: "playerOfMatch",
    permission: "player-of-match:vote",
  },
  {
    label: "Fixture",
    href: "/fixture",
    icon: "fixture",
    permission: "fixture:read",
  },
  {
    label: "Plantel",
    href: "/squad",
    icon: "players",
    permission: "squad:read",
  },
  {
    label: "Jugadores",
    href: "/players",
    icon: "players",
    permission: "players:read",
  },
  {
    label: "Equipos",
    href: "/teams",
    icon: "teams",
    permission: "teams:manage",
  },
  {
    label: "Cash Flow",
    href: "/cash-flow",
    icon: "cashFlow",
    permission: "cash-flow:read",
  },
  {
    label: "Gastos",
    href: "/gastos",
    icon: "expenses",
    permission: "player-expenses:manage",
  },
  {
    label: "Seguimiento de cuotas",
    mobileLabel: "Cuotas",
    href: "/seguimiento-cuotas",
    icon: "feeTracking",
    permission: "notifications:manage",
  },
  {
    label: "Camisetas",
    href: "/seguimiento-camisetas",
    icon: "equipmentTracking",
    permission: "notifications:manage",
  },
  {
    label: "Calculador de cuota",
    mobileLabel: "Calculador",
    href: "/fee-calculator",
    icon: "feeCalculator",
    permission: "fee-calculator:manage",
  },
  {
    label: "Registros DT",
    mobileLabel: "DT",
    href: "/coach-records",
    icon: "coachRecords",
    permission: "coach-records:manage",
  },
  {
    label: "Pagos",
    href: "/payments",
    icon: "payments",
    permission: "payments:manage",
  },
  {
    label: "Encuestas",
    href: "/encuestas",
    icon: "surveys",
    permission: "surveys:manage",
  },
  {
    label: "Notificaciones",
    mobileLabel: "Avisos",
    href: "/notifications",
    icon: "notifications",
    permission: "notifications:manage",
  },
  {
    label: "API REST",
    href: "/api-docs",
    icon: "api",
    permission: "api:read",
  },
  {
    label: "Usuarios",
    href: "/users",
    icon: "users",
    permission: "users:manage",
  },
  {
    label: "Reportes",
    href: "/reports",
    icon: "reports",
    permission: "exports:read",
  },
  {
    label: "Configuración",
    mobileLabel: "Ajustes",
    href: "/settings",
    icon: "settings",
    permission: "settings:write",
  },
];

const adminNavigationHrefs = new Set([
  "/",
  "/account",
  "/player-of-match",
  "/fixture",
  "/players",
  "/teams",
  "/cash-flow",
  "/gastos",
  "/seguimiento-cuotas",
  "/seguimiento-camisetas",
  "/fee-calculator",
  "/coach-records",
  "/payments",
  "/encuestas",
  "/notifications",
  "/api-docs",
  "/users",
  "/reports",
  "/settings",
]);

export function getVisibleNavigationItems(user: AuthUser) {
  const permittedItems = navigationItems.filter((item) =>
    hasPermission(user, item.permission),
  );

  if (user.role !== "admin") {
    return permittedItems;
  }

  return permittedItems.filter((item) => adminNavigationHrefs.has(item.href));
}

const clubSite = "https://la-nueva-guardia.vercel.app/";
type SidebarItem = Pick<NavigationItem, "label" | "href" | "icon">;

// Los dos accesos públicos son exclusivos del lateral. /squad mantiene sus permisos.
export function getSidebarNavigationItems(user: AuthUser): SidebarItem[] {
  const items: SidebarItem[] = getVisibleNavigationItems(user).map((item) =>
    item.href === "/squad" ? { ...item, label: "Plantel interno" } : item,
  );
  const profile = items.findIndex((item) => item.href === "/account");
  if (profile !== -1) {
    items.splice(profile + 1, 0, {
      label: "Información personal",
      href: "/account?section=personal",
      icon: "account",
    });
  }
  const fixture = items.findIndex((item) => item.href === "/fixture");
  items.splice(
    fixture + 1,
    0,
    { label: "Museo virtual", href: clubSite + "#museo", icon: "museum" },
    { label: "Plantel", href: clubSite + "#plantel", icon: "roster" },
  );
  return items;
}

const mobileOrder = [
  "/account",
  "/mi-cuota",
  "/players",
  "/squad",
  "/",
  "/player-of-match",
  "/fixture",
  "/notifications",
  "/encuestas",
  "/teams",
  "/payments",
  "/cash-flow",
  "/seguimiento-cuotas",
  "/seguimiento-camisetas",
  "/fee-calculator",
  "/coach-records",
  "/api-docs",
  "/users",
  "/reports",
  "/settings",
];

export function orderMobileNavigationItems<T extends { href: string }>(items: T[]) {
  if (!items.some((item) => item.href === "/")) return items;
  const rank = (href: string) => {
    const index = mobileOrder.indexOf(href);
    return index === -1 ? mobileOrder.length : index;
  };
  return [...items].sort((a, b) => rank(a.href) - rank(b.href));
}

export function isActivePath(pathname: string, href: string) {
  const section =
    pathname === "/pagar-cuota"
      ? "/mi-cuota"
      : pathname === "/match-attendance"
        ? "/fixture"
        : pathname;
  return section === href || (href !== "/" && section.startsWith(href + "/"));
}
