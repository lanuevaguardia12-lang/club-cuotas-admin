import { SectionHeader } from "@/components/layout/section-header";

interface EmptySectionProps {
  eyebrow: string;
  title: string;
  description: string;
}

export function EmptySection({ eyebrow, title, description }: EmptySectionProps) {
  return (
    <main className="grid gap-6">
      <SectionHeader eyebrow={eyebrow} title={title} description={description} />
    </main>
  );
}
