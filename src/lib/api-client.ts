import { supabase } from './supabase';

const API_URL = (import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL)?.trim().replace(/\/+$/, '');

async function getAccessToken() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not configured.');
  }

  const token = await getAccessToken();
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Network request failed.';
    throw new Error(
      `Could not reach backend at ${API_URL}. Check Railway availability and CORS FRONTEND_URL settings. Original error: ${message}`,
    );
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(payload?.error || 'Backend request was unauthorized. Please sign in again.');
    }

    throw new Error(payload?.error || `Backend request failed with status ${response.status}.`);
  }

  return payload as T;
}
