export class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export async function api(path, options = {}) {
  const { body, headers, ...requestOptions } = options
  const response = await fetch(path, {
    credentials: 'include',
    ...requestOptions,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new ApiError('The API did not return a JSON response. Please try again.', response.status)
  }
  const data = await response.json()

  if (!response.ok) {
    throw new ApiError(data.error || 'Request failed. Please try again.', response.status, data)
  }
  return data
}

