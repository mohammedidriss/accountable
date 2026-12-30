export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** A message for each field that needs correcting. */
    readonly fields: Record<string, string> = {},
    readonly body?: unknown,
  ) {
    super(message)
  }
}

const UNREACHABLE = 'Accountable is not responding. Check that it is still running, then try again.'

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined || isForm ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined || isForm ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, UNREACHABLE)
  }
  if (response.status === 204) return undefined as T

  const reply = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(response.status, reply?.message ?? UNREACHABLE, reply?.fields, reply)
  }
  return reply as T
}
