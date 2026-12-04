"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

import LoaderLNG from "@/components/loader-lng/LoaderLNG";

interface NavigationLoadingContextValue {
  hideNavigationLoading: () => void;
  showNavigationLoading: (description?: string) => void;
}

const NavigationLoadingContext = createContext<NavigationLoadingContextValue | null>(
  null,
);

interface NavigationLoadingProviderProps {
  children: React.ReactNode;
  delayMs?: number;
}

export function NavigationLoadingProvider({
  children,
  delayMs = 0,
}: NavigationLoadingProviderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [description, setDescription] = useState("");
  const [loaderVisible, setLoaderVisible] = useState(false);
  const [done, setDone] = useState(false);
  const [loaderKey, setLoaderKey] = useState(0);
  const timeoutRef = useRef<number | null>(null);
  const loaderVisibleRef = useRef(false);
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const clearPendingLoading = useCallback(() => {
    if (timeoutRef.current === null) {
      return;
    }

    window.clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  }, []);

  const hideNavigationLoading = useCallback(() => {
    clearPendingLoading();
    if (loaderVisibleRef.current) {
      setDone(true);
      return;
    }
    setDescription("");
  }, [clearPendingLoading]);

  const finishNavigationLoading = useCallback(() => {
    loaderVisibleRef.current = false;
    setLoaderVisible(false);
    setDone(false);
    setDescription("");
  }, []);

  const showNavigationLoading = useCallback(
    (nextDescription?: string) => {
      const resolvedDescription = nextDescription ?? "Cargando sección...";

      clearPendingLoading();
      setDone(false);
      setLoaderKey((current) => current + 1);
      setDescription(resolvedDescription);

      if (delayMs <= 0) {
        loaderVisibleRef.current = true;
        setLoaderVisible(true);
        return;
      }

      loaderVisibleRef.current = false;
      setLoaderVisible(false);
      timeoutRef.current = window.setTimeout(() => {
        loaderVisibleRef.current = true;
        setLoaderVisible(true);
        timeoutRef.current = null;
      }, delayMs);
    },
    [clearPendingLoading, delayMs],
  );

  useEffect(() => {
    hideNavigationLoading();
  }, [hideNavigationLoading, routeKey]);

  useEffect(() => clearPendingLoading, [clearPendingLoading]);

  useEffect(() => {
    if (!description) {
      return;
    }

    const timeout = window.setTimeout(() => setDone(true), 15000);

    return () => window.clearTimeout(timeout);
  }, [description]);

  const value = useMemo<NavigationLoadingContextValue>(
    () => ({
      hideNavigationLoading,
      showNavigationLoading,
    }),
    [hideNavigationLoading, showNavigationLoading],
  );

  return (
    <NavigationLoadingContext.Provider value={value}>
      {loaderVisible ? (
        <LoaderLNG
          key={loaderKey}
          done={done}
          label={description || "Cargando sección..."}
          onFinish={finishNavigationLoading}
        />
      ) : null}
      {children}
    </NavigationLoadingContext.Provider>
  );
}

export function useNavigationLoading() {
  const context = useContext(NavigationLoadingContext);

  if (!context) {
    throw new Error(
      "useNavigationLoading debe usarse dentro de NavigationLoadingProvider.",
    );
  }

  return context;
}
