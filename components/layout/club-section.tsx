"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const origin = "https://la-nueva-guardia.vercel.app";
const titles = { plantel: "Plantel", museo: "Museo virtual" };

export function ClubSection({ section }: { section: keyof typeof titles }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<"initial" | "loading" | "ready" | "error">(
    "initial",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setStatus("error"), 25000);
    function receive(event: MessageEvent) {
      if (
        event.origin !== origin ||
        event.source !== frame.current?.contentWindow ||
        event.data !== "lng:ready"
      )
        return;
      window.clearTimeout(timer);
      setStatus("ready");
    }
    window.addEventListener("message", receive);
    // Iniciar la vista después de escuchar el aviso, incluso con la caché caliente.
    setStatus("loading");
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [section, attempt]);

  return (
    <main className="club-section relative h-full bg-[var(--club-navy)] text-white">
      {status !== "initial" && (
        <iframe
          src={origin + "/club.html?seccion=" + section}
          ref={frame}
          title={titles[section]}
          className="block size-full border-0"
          sandbox="allow-scripts allow-same-origin"
          referrerPolicy="no-referrer"
          inert={status !== "ready"}
        />
      )}
      {status !== "ready" && (
        <div
          className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-[var(--club-navy)] p-5 text-center"
          role="status"
        >
          {status !== "error" ? (
            <p>Cargando {titles[section]}…</p>
          ) : (
            <>
              <p>No se pudo cargar la sección.</p>
              <Button
                variant="secondary"
                onClick={() => {
                  setStatus("initial");
                  setAttempt((count) => count + 1);
                }}
              >
                Reintentar
              </Button>
            </>
          )}
        </div>
      )}
    </main>
  );
}
