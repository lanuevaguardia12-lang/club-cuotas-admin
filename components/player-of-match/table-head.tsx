import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function TableHead({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        "text-muted-foreground h-11 px-2 text-left align-middle font-medium sm:px-4",
        className,
      )}
    >
      {children}
    </th>
  );
}
