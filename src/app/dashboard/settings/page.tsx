import { requireAuth } from '@/modules/auth/index';
import { createClient } from '@/lib/supabase/server';
import { GoogleSettingsPanel } from '@/components/google-settings-panel';
import { SerpSettingsPanel } from '@/components/serp-settings-panel';

export default async function SettingsPage() {
  const user = await requireAuth();
  const supabase = await createClient();

  const { data: integration } = await supabase
    .from('user_integrations')
    .select('scopes, created_at')
    .eq('user_id', user.id)
    .single();

  const { data: googleSettings } = await supabase
    .from('user_google_settings')
    .select('gsc_site_url, ga4_property_id, ga4_property_name')
    .eq('user_id', user.id)
    .single();

  const { data: serpSettings } = await supabase
    .from('user_serp_settings')
    .select('dataforseo_login, dataforseo_key')
    .eq('user_id', user.id)
    .single();

  const isConnected = !!integration;

  return (
    <div className="min-h-screen pb-16">
      <div className="mx-auto max-w-[780px] px-4 md:px-6 pt-8 md:pt-10">
        <div className="mb-8">
          <h1 className="text-[22px] font-semibold text-zinc-50 tracking-tight">Settings</h1>
          <p className="text-[13px] text-zinc-500 mt-0.5">Manage integrations and preferences</p>
        </div>

        <div className="flex flex-col gap-6">
          {/* Google Integration */}
          <GoogleSettingsPanel
            isConnected={isConnected}
            connectedAt={integration?.created_at as string | undefined}
            gscSiteUrl={googleSettings?.gsc_site_url as string | null}
            ga4PropertyId={googleSettings?.ga4_property_id as string | null}
            ga4PropertyName={googleSettings?.ga4_property_name as string | null}
          />

          {/* Competitor SERP API */}
          <SerpSettingsPanel
            initialLogin={serpSettings?.dataforseo_login as string | null ?? null}
            initialKey={serpSettings?.dataforseo_key as string | null ?? null}
          />

          {/* Account section */}
          <div className="rounded-xl border border-white/[0.07] bg-zinc-900/40 p-6">
            <div className="flex items-center gap-3 mb-1">
              <div className="text-[14px] font-semibold text-zinc-100">Account</div>
            </div>
            <p className="text-[13px] text-zinc-500 mb-4">Signed in as {user.email}</p>
            <div className="text-[12px] text-zinc-600">
              Account management (password change, deletion) coming soon.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
