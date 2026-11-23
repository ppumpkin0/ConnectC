// One small wrapper around fetch() that every page uses to call the Express API.
// Why a wrapper? So JSON handling, cookies, and error shapes are handled in one place
// instead of being copy-pasted into every page.
//
// Usage:
//   const orgs = await api.get('/orgs?q=chess')
//   await api.post('/auth/login', { email, password })
// On failure it throws an ApiError whose .errors holds field-level messages
// (e.g. { email: 'Must be a Towson email' }) that forms can show next to each input.

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors || {}
  }
}

async function request(method, path, body) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include', // send the session cookie with every request
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    // TR#2: the network itself failed. Say so plainly; never pretend the action worked.
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.')
  }

  // 204 No Content (e.g. after a delete) has no body to parse
  const data = res.status === 204 ? null : await res.json().catch(() => null)

  if (!res.ok) {
    throw new ApiError(res.status, data?.error || 'Request failed.', data?.errors)
  }
  return data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body ?? {}),
  patch: (path, body) => request('PATCH', path, body ?? {}),
  delete: (path, body) => request('DELETE', path, body),
}
