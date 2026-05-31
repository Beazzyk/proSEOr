-- Switch from DataForSEO to SerpAPI credentials
-- DataForSEO uses login + key (HTTP Basic Auth); SerpAPI uses a single API key
ALTER TABLE user_serp_settings DROP COLUMN IF EXISTS dataforseo_login;
ALTER TABLE user_serp_settings RENAME COLUMN dataforseo_key TO serpapi_key;
