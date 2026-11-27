const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const TABLE_PATTERN = /^[A-Za-z0-9-]{1,8}$/;

export type ScanTarget = {
  restaurantId: string;
  /** Table label from the QR code, e.g. "4" or "T12". Null when the code has none. */
  table: string | null;
};

/**
 * Reads a restaurant (and optional table) from whatever a QR code or a typed
 * code contains.
 *
 * Accepted formats (matching the backend README plus our own routes):
 *   restaurant_101
 *   restaurant_id=restaurant_101[&table=4]
 *   /menu/restaurant_101
 *   /r/restaurant_101[?table=4]
 *   https://any.host/r/restaurant_101?table=4
 *
 * Returns null when nothing ID-shaped is found. Callers must still confirm the
 * restaurant exists via the backend; this only parses.
 */
export function parseScanTarget(raw: string): ScanTarget | null {
  const input = raw.trim();
  if (!input) return null;

  const table = cleanTable(input.match(/(?:^|[?&])table=([^&#\s]+)/)?.[1]);

  const param = input.match(/(?:^|[?&])restaurant_id=([^&#\s]+)/);
  if (param) return withTable(cleanId(safeDecode(param[1])), table);

  const path = input.replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  const segment = path.match(/(?:^|\/)(?:menu|r)\/([^/]+)/);
  if (segment) return withTable(cleanId(safeDecode(segment[1])), table);

  // A bare code must be the whole input (no URL that pointed somewhere else).
  return withTable(cleanId(input.split(/[?#&]/)[0]), table);
}

/** Backwards-compatible helper used by the typed-code form. */
export function parseRestaurantCode(raw: string): string | null {
  return parseScanTarget(raw)?.restaurantId ?? null;
}

export function cleanTable(value: string | null | undefined): string | null {
  if (!value) return null;
  const table = safeDecode(value).trim();
  return TABLE_PATTERN.test(table) ? table : null;
}

export const MAX_TABLES = 60;

/** "1-6, 10, T12" -> ["1","2","3","4","5","6","10","T12"]. Invalid parts are ignored. */
export function parseTables(input: string): string[] {
  const tables: string[] = [];
  for (const part of input.split(",").map((p) => p.trim()).filter(Boolean)) {
    const range = part.match(/^(\d{1,4})\s*-\s*(\d{1,4})$/);
    if (range) {
      const [from, to] = [Number(range[1]), Number(range[2])].sort((a, b) => a - b);
      for (let n = from; n <= to && tables.length < MAX_TABLES; n++) tables.push(String(n));
    } else if (TABLE_PATTERN.test(part)) {
      tables.push(part);
    }
    if (tables.length >= MAX_TABLES) break;
  }
  return [...new Set(tables)];
}

function withTable(restaurantId: string | null, table: string | null): ScanTarget | null {
  return restaurantId ? { restaurantId, table } : null;
}

function cleanId(value: string): string | null {
  const id = value.trim();
  return ID_PATTERN.test(id) ? id : null;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
