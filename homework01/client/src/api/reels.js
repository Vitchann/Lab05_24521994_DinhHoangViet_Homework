const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export async function apiRequest(path, options = {}) {
  const response = await fetch(baseUrl + '/api/v2/reels' + path, {
    ...options, credentials: 'include'
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, body.error ?? 'The server could not complete this request.');
  return body;
}
export async function fetchReels(signal) {
  const first = await apiRequest('?limit=100&page=1', { signal });
  const items = [...first.items];
  // Fetch the backend pages first; UI filtering and slicing are pure render calculations.
  for (let page = 2; page <= first.totalPages; page++) {
    const next = await apiRequest('?limit=100&page=' + page, { signal });
    items.push(...next.items);
  }
  return [...new Map(items.map(reel => [reel._id, reel])).values()];
}
export function endorseReel(id, signal) {
  return apiRequest('/' + encodeURIComponent(id) + '/endorse', { method: 'PATCH', signal });
}
