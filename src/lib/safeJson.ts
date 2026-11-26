export async function safeParseJson<T = any>(res: Response): Promise<T> {
  const raw = await res.text();
  if (!raw) {
    return {} as T;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(
      res.status >= 400
        ? `Service unavailable (HTTP ${res.status}). Please refresh or try again shortly.`
        : 'Unexpected response from server. Please refresh and try again.'
    );
  }
}

export function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  try {
    const token = typeof window !== 'undefined' ? localStorage.getItem('kindred_token') : null;
    if (token) {
      return { ...extra, Authorization: `Bearer ${token}` };
    }
  } catch {
    // Ignore storage access errors
  }
  return { ...extra };
}

