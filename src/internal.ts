/**
 * Shared internal helpers.
 *
 * Nothing in this module is part of the public API — it exists so the
 * public modules can validate input, strip invisible characters, and expose
 * immutable collections without duplicating code.
 */

/** ZWNJ (U+200C) and ZWJ (U+200D) — invisible, but they break exact matching. */
const ZERO_WIDTH_RE = /[‌‍]/gu;

/** Remove ZWNJ / ZWJ characters from `s`. */
export function stripZeroWidthChars(s: string): string {
  return s.replace(ZERO_WIDTH_RE, "");
}

/** Human-readable description of a value, for error messages. */
function describe(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "an array";
  return typeof value;
}

/**
 * Throw a `TypeError` unless `value` is a string.
 *
 * The public API is typed for `string` inputs; passing anything else is a
 * programming error and deserves a clear message instead of a raw
 * "Cannot read properties of null" from the JS runtime.
 */
export function assertString(value: unknown, fn: string): asserts value is string {
  if (typeof value !== "string") {
    throw new TypeError(
      `${fn}() expects a string, received ${describe(value)}`,
    );
  }
}

/** Throw a `TypeError` unless `value` is an array of strings. */
export function assertStringArray(
  value: unknown,
  fn: string,
): asserts value is readonly string[] {
  if (!Array.isArray(value)) {
    throw new TypeError(
      `${fn}() expects an array of strings, received ${describe(value)}`,
    );
  }
  for (const item of value) {
    if (typeof item !== "string") {
      throw new TypeError(
        `${fn}() expects an array of strings, received an array containing ${describe(item)}`,
      );
    }
  }
}

/** Set methods that would mutate a shared collection. */
const SET_MUTATORS = new Set(["add", "delete", "clear"]);

/** Map methods that would mutate a shared collection. */
const MAP_MUTATORS = new Set(["set", "delete", "clear"]);

function readOnlyError(name: string): TypeError {
  return new TypeError(`${name} is read-only and cannot be modified`);
}

/**
 * Wrap a `Set` so that mutating methods throw instead of silently
 * corrupting state that is shared with every other consumer of the module.
 *
 * `Object.freeze` is not enough here: it does not stop `Set.prototype.add`.
 */
export function immutableSet<T>(items: Iterable<T>): ReadonlySet<T> {
  const target = new Set(items);
  return new Proxy(target, {
    get(t, prop) {
      if (typeof prop === "string" && SET_MUTATORS.has(prop)) {
        return () => {
          throw readOnlyError("This set");
        };
      }
      const value = Reflect.get(t, prop, t);
      return typeof value === "function" ? value.bind(t) : value;
    },
    set() {
      throw readOnlyError("This set");
    },
    defineProperty() {
      throw readOnlyError("This set");
    },
    deleteProperty() {
      throw readOnlyError("This set");
    },
  });
}

/**
 * Wrap a `Map` so that mutating methods throw instead of silently
 * corrupting state that is shared with every other consumer of the module.
 */
export function immutableMap<K, V>(
  entries: Iterable<readonly [K, V]>,
): ReadonlyMap<K, V> {
  const target = new Map(entries);
  return new Proxy(target, {
    get(t, prop) {
      if (typeof prop === "string" && MAP_MUTATORS.has(prop)) {
        return () => {
          throw readOnlyError("This map");
        };
      }
      const value = Reflect.get(t, prop, t);
      return typeof value === "function" ? value.bind(t) : value;
    },
    set() {
      throw readOnlyError("This map");
    },
    defineProperty() {
      throw readOnlyError("This map");
    },
    deleteProperty() {
      throw readOnlyError("This map");
    },
  });
}
