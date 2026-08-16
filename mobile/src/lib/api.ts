import Constants from 'expo-constants';

import { supabase } from './supabase';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;
const API_BASE_URL = extra.apiBaseUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Thin fetch wrapper for the FastAPI backend. Every call here is used only
 * for (a) the one-time scenario/crew/bench sync and (b) best-effort
 * ack/incident flushing — never on the hot path of scenario playback, per
 * the offline-demo constraint. Callers should always treat failures as
 * non-fatal and fall back to local cache.
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = { 'Content-Type': 'application/json', ...(await authHeaders()), ...(init?.headers ?? {}) };
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API ${path} -> ${res.status}: ${body}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
