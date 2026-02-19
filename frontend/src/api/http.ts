import type { PluginCtx } from "@ensera/plugin-frontend";
import { createPluginRuntime } from "@ensera/plugin-frontend";

/**
 * Allowed HTTP methods (expand if needed)
 */
export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

/**
 * Standardized HTTP error
 */
export type HttpError = {
  status: number;
  message: string;
};

/**
 * Standardized result wrapper
 */
export type Result<T> = { ok: true; data: T } | { ok: false; error: HttpError };

/**
 * Extract useful message from unknown error shapes
 */
function messageFromUnknown(err: unknown): string {
  const e = err as any;

  return (
    e?.message ||
    e?.payload?.message ||
    e?.payload?.error?.message ||
    "Request failed"
  );
}

/**
 * Ensera plugin.fetch sometimes returns:
 *   { data: T, status, headers, url }
 * and sometimes just T
 *
 * This supports both.
 */
function unwrapResponse<T>(maybeWrapped: any): T {
  if (
    maybeWrapped &&
    typeof maybeWrapped === "object" &&
    "data" in maybeWrapped &&
    ("status" in maybeWrapped || "headers" in maybeWrapped || "url" in maybeWrapped)
  ) {
    return maybeWrapped.data as T;
  }
  return maybeWrapped as T;
}

/**
 * Core JSON request wrapper
 *
 * IMPORTANT:
 * - Always use relative paths ("/spreadsheets")
 * - Do NOT manually send instanceId
 * - Auth + instance headers injected automatically
 */
export async function requestJson<TResponse>(
  ctx: PluginCtx | undefined,
  path: string,
  opts: {
    method: HttpMethod;
    body?: unknown;
  },
): Promise<Result<TResponse>> {
  if (!ctx) {
    return {
      ok: false,
      error: {
        status: 0,
        message: "Missing PluginCtx (core must provide this)",
      },
    };
  }

  const plugin = createPluginRuntime(ctx);

  try {
    const raw = await plugin.fetch<any>(path, {
      method: opts.method,
      json: typeof opts.body === "undefined" ? undefined : opts.body,
    });

    const data = unwrapResponse<any>(raw);

    if (data && typeof data === "object" && "ok" in data) {
      if (data.ok) {
        return { ok: true, data: data.data as TResponse };
      }

      return {
        ok: false,
        error: {
          status:
            typeof data?.error?.status === "number" ? data.error.status : 0,
          message:
            typeof data?.error === "string"
              ? data.error
              : (data?.error?.message ?? "Request failed"),
        },
      };
    }

    return { ok: true, data: data as TResponse };
  } catch (err: any) {
    const status =
      typeof err?.status === "number"
        ? err.status
        : typeof err?.payload?.status === "number"
          ? err.payload.status
          : 0;

    return {
      ok: false,
      error: { status, message: messageFromUnknown(err) },
    };
  }
}
