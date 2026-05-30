-- Google OAuth integration tokens per user
CREATE TABLE user_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ NOT NULL,
  scopes TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "integrations_select_own" ON user_integrations
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "integrations_insert_own" ON user_integrations
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "integrations_update_own" ON user_integrations
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "integrations_delete_own" ON user_integrations
  FOR DELETE USING (auth.uid() = user_id);

-- User-selected GSC site + GA4 property after connecting
CREATE TABLE user_google_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  gsc_site_url TEXT,          -- e.g. "https://example.com/" or "sc-domain:example.com"
  ga4_property_id TEXT,       -- e.g. "properties/123456789"
  ga4_property_name TEXT,     -- display name
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_google_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "google_settings_select_own" ON user_google_settings
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "google_settings_insert_own" ON user_google_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "google_settings_update_own" ON user_google_settings
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "google_settings_delete_own" ON user_google_settings
  FOR DELETE USING (auth.uid() = user_id);
