export type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INSUFFICIENT_STOCK"
  | "INVALID_STATE_TRANSITION"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    code: ErrorCode,
    message: string,
    status = 400,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export type ActionResult<T = undefined> =
  | (T extends undefined
      ? { ok: true; message?: string }
      : { ok: true; data: T; message?: string })
  | {
      ok: false;
      error: {
        code: ErrorCode;
        message: string;
        fieldErrors?: Record<string, string>;
      };
    };

export function okResult<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, ...(message ? { message } : {}) } as ActionResult<T>;
}

export function errResult(
  code: ErrorCode,
  message: string,
  fieldErrors?: Record<string, string>
): ActionResult<never> {
  return {
    ok: false,
    error: {
      code,
      message,
      ...(fieldErrors ? { fieldErrors } : {}),
    },
  };
}

export function toActionError(
  err: unknown,
  fallbackMessage = "Something went wrong. Please try again."
): ActionResult<never> {
  if (err instanceof AppError) {
    return errResult(err.code, err.message, err.fieldErrors);
  }
  if (
    err instanceof Error &&
    (err.name === "AuthError" || "status" in err)
  ) {
    const maybeStatus = (err as { status?: unknown }).status;
    const status = typeof maybeStatus === "number" ? maybeStatus : 401;
    const code: ErrorCode = status === 403 ? "FORBIDDEN" : "UNAUTHORIZED";
    return errResult(code, err.message);
  }
  return errResult("INTERNAL_ERROR", fallbackMessage);
}

export function collectZodFieldErrors(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
