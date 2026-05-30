import { createClient } from '@/lib/supabase/server';
import { refreshAccessToken } from './auth';
import type { GoogleTokens } from './types';

/**
 * Returns a valid access token for the given user, refreshing if needed.
 * Returns null if the user has no integration or refresh fails.
 */
export async function getValidAccessToken(userId: string): Promise<string | null> {
  const supabase = await createClient();

  const { data: row } = await supabase
    .from('user_integrations')
    .select('access_token, refresh_token, token_expires_at')
    .eq('user_id', userId)
    .single();

  if (!row) return null;

  const expiresAt = new Date(row.token_expires_at as string);
  const isExpired = expiresAt.getTime() - Date.now() < 60_000; // refresh 1 min early

  if (!isExpired) return row.access_token as string;

  if (!row.refresh_token) return null;

  try {
    const fresh = await refreshAccessToken(row.refresh_token as string);
    await supabase
      .from('user_integrations')
      .update({
        access_token: fresh.accessToken,
        refresh_token: fresh.refreshToken,
        token_expires_at: fresh.expiresAt.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId);
    return fresh.accessToken;
  } catch {
    return null;
  }
}

export async function saveTokens(userId: string, tokens: GoogleTokens): Promise<void> {
  const supabase = await createClient();
  await supabase
    .from('user_integrations')
    .upsert({
      user_id: userId,
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      token_expires_at: tokens.expiresAt.toISOString(),
      scopes: tokens.scopes,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
}

export async function deleteTokens(userId: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from('user_integrations').delete().eq('user_id', userId);
  await supabase.from('user_google_settings').delete().eq('user_id', userId);
}

export async function isConnected(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('user_integrations')
    .select('user_id')
    .eq('user_id', userId)
    .single();
  return !!data;
}
