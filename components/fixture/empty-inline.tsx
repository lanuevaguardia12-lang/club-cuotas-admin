export function EmptyInline({ detail, title }: { detail: string; title: string }) {
  return (
    <div className="text-center">
      <p className="font-semibold">{title}</p>
      <p className="text-muted-foreground mt-1 text-sm">{detail}</p>
    </div>
  );
}
