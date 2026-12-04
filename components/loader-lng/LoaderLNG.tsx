"use client";

import type { CSSProperties } from "react";

import LoaderLNGImplementation from "./LoaderLNG.jsx";

export interface LoaderLNGProps {
  className?: string;
  done?: boolean;
  fullscreen?: boolean;
  label?: string;
  onFinish?: () => void;
  progress?: number;
  style?: CSSProperties;
}

export default function LoaderLNG(props: LoaderLNGProps) {
  return <LoaderLNGImplementation {...props} />;
}
