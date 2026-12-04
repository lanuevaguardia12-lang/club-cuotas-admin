"use client";

import { useEffect, useState } from "react";

import LoaderLNG from "@/components/loader-lng/LoaderLNG";

export function DelayedLoaderLNG() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(true), 300);
    return () => window.clearTimeout(timeout);
  }, []);

  return visible ? <LoaderLNG /> : null;
}
