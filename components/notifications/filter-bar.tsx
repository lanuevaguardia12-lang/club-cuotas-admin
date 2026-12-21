import Link from "next/link";
import { Button } from "@/components/ui/button";

export function FilterBar({
  items,
  label,
}: {
  items: Array<{ active: boolean; href: string; label: string }>;
  label: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground text-xs font-semibold uppercase">
        {label}
      </span>
      {items.map((item) => (
        <Button
          key={item.href}
          asChild
          size="sm"
          variant={item.active ? "default" : "outline"}
        >
          <Link href={item.href}>{item.label}</Link>
        </Button>
      ))}
    </div>
  );
}
