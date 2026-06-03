import { createServiceClient } from '@/lib/supabase/server';
import { refreshAccessToken } from './auth';
import type { GoogleTokens } from './types';

/**
 * Returns a valid access token for the given user, refreshing if needed.
 * Returns null if the user has no integration or refresh fails.
 */
export async function getValidAccessToken(userId: string): Promise<string | null> {
  const supabase = await createServiceClient();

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
    const { error: updateError } = await supabase
      .from('user_integrations')
      .update({
        access_token: fresh.accessToken,
        refresh_token: fresh.refreshToken,
        token_expires_at: fresh.expiresAt.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId);
    if (updateError) {
      console.error('[token-store] Failed to persist refreshed token:', updateError.message);
    }
    return fresh.accessToken;
  } catch (err) {
    // On invalid_grant the refresh token has been revoked/consumed — clear stale tokens
    // so the user is prompted to reconnect rather than looping on broken credentials.
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('invalid_grant')) {
      const { error: deleteError } = await supabase
        .from('user_integrations')
        .delete()
        .eq('user_id', userId);
      if (deleteError) {
        console.error('[token-store] Failed to clear stale tokens after invalid_grant:', deleteError.message);
      }
    }
    return null;
  }
}

export async function saveTokens(userId: string, tokens: GoogleTokens): Promise<void> {
  const supabase = await createServiceClient();
  const { error } = await supabase
    .from('user_integrations')
    .upsert({
      user_id: userId,
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      token_expires_at: tokens.expiresAt.toISOString(),
      scopes: tokens.scopes,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

  if (error) {
    throw new Error(`Failed to save Google tokens: ${error.message}`);
  }
}

export async function deleteTokens(userId: string): Promise<void> {
  const supabase = await createServiceClient();
  const [r1, r2] = await Promise.all([
    supabase.from('user_integrations').delete().eq('user_id', userId),
    supabase.from('user_google_settings').delete().eq('user_id', userId),
  ]);
  if (r1.error) console.error('[token-store] Failed to delete user_integrations:', r1.error.message);
  if (r2.error) console.error('[token-store] Failed to delete user_google_settings:', r2.error.message);
}

export async function isConnected(userId: string): Promise<boolean> {
  const supabase = await createServiceClient();
  const { data } = await supabase
    .from('user_integrations')
    .select('user_id')
    .eq('user_id', userId)
    .single();
  return !!data;
}
