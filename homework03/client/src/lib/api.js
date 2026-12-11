const baseUrl = import.meta.env.VITE_API_BASE_URL || '';

export async function apiRequest(path, user, options = {}) {
  const token = await user.getIdToken();
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    signal: options.signal,
    headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error?.message || `Request failed with HTTP ${response.status}.`);
  return result;
}
