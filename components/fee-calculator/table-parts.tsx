import { type ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

export function EmptyTableState({
  description,
  title,
}: {
  description: string;
  title: string;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="p-5">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-muted-foreground mt-2 text-sm">{description}</p>
      </CardContent>
    </Card>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <th className="text-muted-foreground h-12 px-4 text-left align-middle font-medium">
      {children}
    </th>
  );
}
