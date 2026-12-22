const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api/v1'
).replace(/\/+$/, '')

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function readErrorMessage(value: unknown): string {
  if (typeof value !== 'object' || value === null || !('detail' in value)) {
    return 'The request could not be completed.'
  }

  const detail = value.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const messages = detail.flatMap((item) => {
      if (
        typeof item === 'object' &&
        item !== null &&
        'msg' in item &&
        typeof item.msg === 'string'
      ) {
        return [item.msg]
      }
      return []
    })
    if (messages.length > 0) return messages.join(' ')
  }

  return 'The request could not be completed.'
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers,
    })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError(
        'Cannot reach the VEYA API. Check that the backend is running and its URL is configured.',
      )
    }
    throw error
  }

  if (!response.ok) {
    let responseBody: unknown
    try {
      responseBody = await response.json()
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
    throw new ApiError(readErrorMessage(responseBody), response.status)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
