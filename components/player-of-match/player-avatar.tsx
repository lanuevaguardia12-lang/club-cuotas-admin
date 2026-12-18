import { cn } from "@/lib/utils";

export function PlayerAvatar({
  className,
  fit = "cover",
  name,
  photoDataUrl,
}: {
  className: string;
  fit?: "contain" | "cover";
  name: string;
  photoDataUrl?: string;
}) {
  return (
    <div
      className={cn(
        "grid aspect-square shrink-0 place-items-center overflow-hidden rounded-full border-white/80 bg-white/20 shadow-md",
        className,
      )}
    >
      {photoDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoDataUrl}
          alt={`Foto de ${name}`}
          className={cn(
            "size-full",
            fit === "contain" ? "object-contain p-1" : "object-cover",
          )}
        />
      ) : (
        <span className="text-lg font-black">{getInitials(name)}</span>
      )}
    </div>
  );
}

function getInitials(name: string) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return initials || "MVP";
}
