/**
 * An expected failure whose message is safe to show to users (in Vietnamese).
 * Route handlers turn it into `{ error, code }` with `status`; anything else becomes a 500.
 */
export class ServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 400,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

export const badInput = (message: string) => new ServiceError("invalid_input", message, 400);
export const notFound = (message: string) => new ServiceError("not_found", message, 404);
export const conflict = (code: string, message: string) => new ServiceError(code, message, 409);
export const forbidden = (message: string) => new ServiceError("forbidden", message, 403);
