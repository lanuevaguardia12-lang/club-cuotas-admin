import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";

export const leagueRequests = new AsyncLocalStorage<Map<string, Promise<string>>>();

let activeLeagueRequests = 0;

const waitingLeagueRequests: Array<() => void> = [];

/** Comparte pedidos idénticos durante la actualización y limita la concurrencia hacia la liga. */
export async function fetchLeagueHtml(url: string, options: { ajax?: boolean } = {}) {
  const requests = leagueRequests.getStore();
  const key = `${options.ajax ? "ajax:" : ""}${url}`;
  const existing = requests?.get(key);

  if (existing) {
    return existing;
  }

  const pending = requestLeagueHtml(url, options);
  requests?.set(key, pending);
  return pending;
}

async function requestLeagueHtml(url: string, options: { ajax?: boolean }) {
  await new Promise<void>((resolve) => {
    const start = () => {
      activeLeagueRequests += 1;
      resolve();
    };

    if (activeLeagueRequests < 6) {
      start();
    } else {
      waitingLeagueRequests.push(start);
    }
  });

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
      headers: {
        Accept: "text/html,application/xhtml+xml",
        ...(options.ajax ? { "X-Requested-With": "XMLHttpRequest" } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Liga Country Sur respondio ${response.status}`);
    }

    return await response.text();
  } finally {
    activeLeagueRequests -= 1;
    waitingLeagueRequests.shift()?.();
  }
}
