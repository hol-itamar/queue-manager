/** One error type for the whole UI, whatever the transport. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }

  get isNotFound() {
    return this.status === 404
  }

  /** Not signed in as staff, or the session expired. */
  get isUnauthorized() {
    return this.status === 401
  }

  /** 0 = the request never got a response (backend down, CORS, offline). */
  get isNetwork() {
    return this.status === 0
  }
}

interface FastApiValidationItem {
  loc?: (string | number)[]
  msg?: string
}

/**
 * FastAPI returns `{ detail: "text" }` for HTTPException and
 * `{ detail: [{ loc, msg, type }] }` for 422 validation errors.
 */
export function messageFromErrorBody(body: unknown, fallback: string): string {
  if (body && typeof body === 'object' && 'detail' in body) {
    const detail = (body as { detail: unknown }).detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) {
      return detail
        .map((item: FastApiValidationItem) => {
          const field = item.loc?.filter((p) => p !== 'body').join('.')
          return field ? `${field}: ${item.msg ?? 'invalid'}` : (item.msg ?? 'invalid')
        })
        .join('; ')
    }
  }
  return fallback
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.isNetwork) return "Can't reach the backend. Check that the API is running and the URL is right."
    return error.message
  }
  if (error instanceof Error) return error.message
  return 'Something went wrong.'
}
