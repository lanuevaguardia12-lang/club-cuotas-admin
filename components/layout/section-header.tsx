import type { ReactNode } from "react";

import type { DataSourceStatus } from "@/types/dashboard";

interface SectionHeaderProps {
  eyebrow: ReactNode;
  title: string;
  description?: string;
  status?: DataSourceStatus;
  children?: ReactNode;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  status,
  children,
}: SectionHeaderProps) {
  return (
    <header className="club-heading">
      <div className="club-stadium">
        <div className="flex flex-wrap items-center gap-3">
          <div className="club-eyebrow">{eyebrow}</div>
          {status && status !== "ready" && (
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
              {status === "error" ? "Error de carga" : "Sin datos"}
            </span>
          )}
        </div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="club-tools">{children}</div>}
    </header>
  );
}
