/** Result returned by server actions so the UI can show errors without throwing. */
export type ActionResult<T = null> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
      /** A list of things to fix, shown as a list. */
      problems?: string[];
    };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail<T = null>(
  error: string,
  fieldErrors?: Record<string, string>,
  problems?: string[],
): ActionResult<T> {
  return { ok: false, error, fieldErrors, problems };
}
