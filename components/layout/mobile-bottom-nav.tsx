"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { navigationIcons } from "@/components/layout/navigation-icons";
import { NavigationLink } from "@/components/ui/navigation-link";
import type { AuthUser } from "@/types/auth";
import {
  getVisibleNavigationItems,
  isActivePath,
  orderMobileNavigationItems,
} from "@/utils/navigation";

export function MobileBottomNav({ user }: { user: AuthUser }) {
  const pathname = usePathname();
  const items = orderMobileNavigationItems(getVisibleNavigationItems(user));
  const rail = useRef<HTMLDivElement>(null);

  // Los roles con más de cinco destinos también pueden entrar por el menú lateral.
  useEffect(() => {
    const list = rail.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current || list.clientWidth === 0) return;
    if (
      current.offsetLeft < list.scrollLeft ||
      current.offsetLeft + current.offsetWidth > list.scrollLeft + list.clientWidth
    ) {
      list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
    }
  }, [pathname]);

  return (
    <nav
      aria-label="Navegación principal"
      className="club-bottom fixed inset-x-0 bottom-0 z-40 lg:hidden"
    >
      <div ref={rail} className="relative flex overflow-x-auto">
        {items.map((item) => {
          const Icon = navigationIcons[item.icon];
          return (
            <NavigationLink
              key={item.href}
              href={item.href}
              title={item.label}
              aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
              loadingMessage={`Cargando ${item.label}...`}
              className="club-nav-link"
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">
                {item.mobileLabel ?? item.label}
              </span>
            </NavigationLink>
          );
        })}
      </div>
    </nav>
  );
}
