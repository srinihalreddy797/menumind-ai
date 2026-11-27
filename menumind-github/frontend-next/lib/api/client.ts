import { API_BASE_URL } from "@/lib/config";

/** Error raised for any failed backend call. `status` is 0 when the server was unreachable. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isNotFound() {
    return this.status === 404;
  }

  get isUnreachable() {
    return this.status === 0;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  timeoutMs?: number;
};

/** Typed JSON request against the MenuMind backend. Works on server and client. */
export async function apiRequest<T>(
  path: string,
  { body, timeoutMs = 10_000, headers, signal, ...init }: RequestOptions = {},
): Promise<T> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: combinedSignal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    // Caller-initiated cancellation is not an API failure; let it propagate untouched.
    if (signal?.aborted) throw error;

    throw new ApiError(
      timeout.aborted
        ? "MenuMind took too long to respond."
        : "Can't reach the MenuMind service.",
      0,
    );
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { detail?: unknown } | null;
    const detail =
      typeof payload?.detail === "string" ? payload.detail : `Request failed (${response.status}).`;
    throw new ApiError(detail, response.status);
  }

  return (await response.json()) as T;
}

/** Turns a backend-relative asset path (e.g. dish images) into an absolute URL. */
export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
