-- DataForSEO SERP API credentials per user
CREATE TABLE user_serp_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  dataforseo_login TEXT,   -- DataForSEO account email / login
  dataforseo_key   TEXT,   -- DataForSEO API key (HTTP Basic Auth password)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_serp_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "serp_settings_select_own" ON user_serp_settings
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "serp_settings_insert_own" ON user_serp_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "serp_settings_update_own" ON user_serp_settings
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "serp_settings_delete_own" ON user_serp_settings
  FOR DELETE USING (auth.uid() = user_id);
