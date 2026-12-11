const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '';

export async function getJson(path, signal) {
  const response = await fetch(`${apiBase}${path}`, { signal, headers: { Accept: 'application/json' } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error?.message || `Request failed with HTTP ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  return payload;
}
