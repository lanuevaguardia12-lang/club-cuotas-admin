import { CircleHelp } from "lucide-react";
import { useState } from "react";

export function Info({
  help,
  label,
  value,
}: {
  help?: string;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="truncate font-medium">
        <AmountWithHelp value={value} help={help} />
      </p>
    </div>
  );
}

export function AmountWithHelp({
  className = "",
  help,
  value,
}: {
  className?: string;
  help?: string;
  value: string;
}) {
  return (
    <span className={`relative inline-flex min-w-0 items-center gap-1 ${className}`}>
      <span className="truncate">{value}</span>
      {help ? <HelpIcon text={help} /> : null}
    </span>
  );
}

function HelpIcon({ text }: { text: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label="Ver cálculo"
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((current) => !current);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
          }
        }}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex shrink-0 cursor-help rounded-full outline-none focus-visible:ring-2"
      >
        <CircleHelp className="size-3.5" aria-hidden="true" />
      </button>
      {open ? (
        <span className="bg-popover text-popover-foreground border-border absolute top-5 right-0 z-50 w-72 max-w-[calc(100vw-2rem)] rounded-md border p-3 text-left text-xs leading-relaxed font-normal whitespace-normal shadow-lg">
          {text}
        </span>
      ) : null}
    </span>
  );
}
