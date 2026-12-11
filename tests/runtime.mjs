import { AsyncLocalStorage } from "node:async_hooks";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const nativeRequire = createRequire(import.meta.url);
const clone = (value) => JSON.parse(JSON.stringify(value));

// Cache only the compiled wrapper. Each runtime has its own modules, mocks and clock.
const compiledModules = new Map();
function compileModule(file) {
  if (!compiledModules.has(file)) {
    const code = ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText;
    const execute = vm.runInThisContext(
      `(function(require,module,exports,Date,fetch){${code}\n})`,
      { filename: file },
    );
    compiledModules.set(file, execute);
  }
  return compiledModules.get(file);
}

export function createRuntime({
  mocks = {},
  fetchImpl,
  now = "2026-10-19T14:00:00Z",
} = {}) {
  const entries = new Map();
  const modules = new Map();
  const cacheScope = new AsyncLocalStorage();
  const expired = [];
  const clock = { now: Date.parse(now) };
  class TestDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [clock.now]));
    }
    static now() {
      return clock.now;
    }
  }
  const nextCache = {
    unstable_cache(fn, keys = [], options = {}) {
      return async (...args) => {
        // Match Next's behavior: nested unstable_cache callbacks bypass reads.
        if (cacheScope.getStore()) return fn(...args);
        const key = JSON.stringify([fn.toString(), keys, args]);
        const saved = entries.get(key);
        if (
          saved &&
          (options.revalidate === false ||
            clock.now - saved.at < (options.revalidate ?? Infinity) * 1000)
        ) {
          return clone(await saved.value);
        }
        const entry = { at: clock.now, tags: options.tags ?? [], value: null };
        entry.value = cacheScope.run(true, () =>
          Promise.resolve().then(() => fn(...args)),
        );
        entries.set(key, entry);
        try {
          return clone(await entry.value);
        } catch (error) {
          entries.delete(key);
          throw error;
        }
      };
    },
    unstable_expireTag(...tags) {
      expired.push(...tags);
      for (const [key, entry] of entries) {
        if (entry.tags.some((tag) => tags.includes(tag))) entries.delete(key);
      }
    },
    revalidatePath() {},
  };
  function load(relative) {
    const file = resolve(root, relative);
    if (modules.has(file)) return modules.get(file).exports;
    const loadedModule = { exports: {} };
    modules.set(file, loadedModule);
    const localRequire = (name) => {
      if (name in mocks) return mocks[name];
      if (name === "googleapis/build/src/apis/sheets/index.js" && "googleapis" in mocks)
        return mocks.googleapis.google;
      if (name === "server-only") return {};
      if (name === "next/cache") return nextCache;
      if (name.startsWith("@/")) return load(`${name.slice(2)}.ts`);
      return nativeRequire(name);
    };
    const execute = compileModule(file);
    execute(
      localRequire,
      loadedModule,
      loadedModule.exports,
      TestDate,
      fetchImpl ??
        (() => {
          throw new Error("Unexpected network request");
        }),
    );
    return loadedModule.exports;
  }
  return { load, entries, expired, clock, nextCache };
}

export function trackSheetsClient() {
  const calls = { clients: 0 };
  return {
    calls,
    googleapis: {
      google: {
        sheets() {
          calls.clients++;
          throw new Error("Unexpected Google Sheets client in a database operation");
        },
      },
    },
  };
}
