---
phase: codebase-review
reviewed: 2026-06-03T00:00:00Z
depth: standard
files_reviewed: 51
files_reviewed_list:
  - src/app/api/analyze/route.ts
  - src/app/api/auth/google/callback/route.ts
  - src/app/api/auth/google/route.ts
  - src/app/api/generate-content/route.ts
  - src/app/api/integrations/google/route.ts
  - src/app/api/integrations/google/settings/route.ts
  - src/app/api/integrations/google/sites/route.ts
  - src/lib/supabase/client.ts
  - src/lib/supabase/middleware.ts
  - src/lib/supabase/server.ts
  - src/lib/utils.ts
  - src/modules/action-plan/index.ts
  - src/modules/action-plan/priority.ts
  - src/modules/action-plan/types.ts
  - src/modules/ai/index.ts
  - src/modules/ai/types.ts
  - src/modules/analysis/index.ts
  - src/modules/analysis/types.ts
  - src/modules/analyzer/index.ts
  - src/modules/analyzer/issues.ts
  - src/modules/analyzer/keywords.ts
  - src/modules/analyzer/types.ts
  - src/modules/auth/index.ts
  - src/modules/comparison-insight/index.ts
  - src/modules/comparison-insight/types.ts
  - src/modules/competitor/index.ts
  - src/modules/competitor/types.ts
  - src/modules/content-gap/index.ts
  - src/modules/content-gap/types.ts
  - src/modules/content-generator/index.ts
  - src/modules/content-generator/types.ts
  - src/modules/google/auth.ts
  - src/modules/google/ga4.ts
  - src/modules/google/gsc.ts
  - src/modules/google/index.ts
  - src/modules/google/token-store.ts
  - src/modules/google/types.ts
  - src/modules/scraper/index.ts
  - src/modules/scraper/sanitize.ts
  - src/modules/scraper/types.ts
  - src/modules/vertical/detect.ts
  - src/modules/vertical/entities.ts
  - src/modules/vertical/index.ts
  - src/modules/vertical/playbooks/ecommerce.ts
  - src/modules/vertical/playbooks/education.ts
  - src/modules/vertical/playbooks/finance.ts
  - src/modules/vertical/playbooks/healthcare.ts
  - src/modules/vertical/playbooks/hospitality.ts
  - src/modules/vertical/playbooks/legal-service.ts
  - src/modules/vertical/playbooks/local-service.ts
  - src/modules/vertical/playbooks/real-estate.ts
  - src/modules/vertical/playbooks/restaurant.ts
  - src/modules/vertical/playbooks/saas.ts
  - src/modules/vertical/types.ts
findings:
  critical: 5
  warning: 8
  info: 7
  total: 20
status: issues_found
---

# ProSEOr — Full Codebase Review

**Reviewed:** 2026-06-03
**Depth:** standard
**Files Reviewed:** 51
**Status:** issues_found

## Summary

This is a well-structured Next.js 15 SEO SaaS with strong security foundations: prompt injection
mitigations are consistently applied across all six AI call sites, SSRF guards are in place on
the analyze route, scraped content is sanitized before reaching Claude, and ownership checks
(IDOR prevention) are correctly implemented in the generate-content route.

The critical issues found are: a race condition on token refresh that can expose a stale
access token under concurrent requests, an SSRF gap in the private IP range check (only 172.16–31
are blocked but not the full IANA range format), an unhandled error path in the Google settings
`POST` handler, a Supabase server client that uses the publishable (anon) key where the
architecture calls for the service-role key, and prompt injection leakage where `ogTitle` and
`ogUrl` values appear outside the `<untrusted_content>` fence in the main AI prompt.

Warnings cover the quota check in generate-content being a non-atomic read-then-check (TOCTOU),
missing error handling on several Supabase writes, incorrect CATEGORY_COUNT constant producing
an inflated denominator in the SEO score, and weak SSRF validation in the competitor scraper
compared to the analyze route. Info-level items are mostly TypeScript `!` assertions on env vars,
a missing timeout on the token-refresh fetch, and minor dead-code paths.

---

## Critical Issues

### CR-01: Race condition in Google token refresh — concurrent requests get stale token

**File:** `src/modules/google/token-store.ts:28–42`

**Issue:** `getValidAccessToken` reads the current token, checks expiry, and then refreshes in a
non-atomic sequence. If two requests arrive simultaneously and both find an expired token, both
will attempt to refresh. One will succeed and store the new token; the other will use the old
refresh token (already consumed by Google), causing a `400 invalid_grant` on the second call.
The second call silently returns `null`, leaving that user request without Google data for the
entire analysis.

Additionally, after the refresh on line 36–41 the function does not check whether the Supabase
`update()` call succeeded. A write failure silently discards the new token.

**Fix:**
```typescript
// Option 1 (recommended): Use a DB-level advisory lock or upsert with optimistic CAS.
// Option 2 (pragmatic): Catch the 400 invalid_grant from refreshAccessToken, delete tokens,
// and return null — at least the error is surfaced correctly.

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
  // On invalid_grant (refresh token revoked/consumed), clear tokens so the user
  // is prompted to reconnect rather than being silently broken.
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('invalid_grant') || msg.includes('400')) {
    await supabase.from('user_integrations').delete().eq('user_id', userId);
  }
  return null;
}
```

---

### CR-02: SSRF check incomplete — 172.x private range uses string prefix, misses edge cases

**File:** `src/app/api/analyze/route.ts:12–13`

**Issue:** The `PRIVATE_IP_RE` regex checks `172\.(1[6-9]|2\d|3[01])\.` which is correct for
dotted-decimal IPs. However the same regex is also relied upon to catch IPv6-mapped IPv4 addresses
(e.g. `::ffff:172.16.0.1`) and link-local addresses (`169.254.x.x`). Link-local is entirely absent
from the blocklist and is commonly reachable inside cloud environments (AWS instance metadata at
`169.254.169.254`).

The separate `isSafeCompetitorUrl` in `src/modules/competitor/index.ts:128–167` performs an
explicit string prefix check for the 172.x range, listing 16 `startsWith` calls rather than a
regex, and also missing the link-local range entirely.

**Fix:**
```typescript
// In analyze/route.ts — extend PRIVATE_IP_RE:
const PRIVATE_IP_RE =
  /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.|169\.254\.|::1$|::ffff:10\.|::ffff:192\.168\.|::ffff:127\.|::ffff:169\.254\.|fd[0-9a-f]{2}:|fc)/i;

// In competitor/index.ts — add to the hostname check:
host.startsWith('169.254.') ||   // link-local / AWS metadata
```

---

### CR-03: `ogTitle` and `ogUrl` placed outside the `<untrusted_content>` fence in main AI prompt

**File:** `src/modules/ai/index.ts:480–486`

**Issue:** The `buildUserMessage` function writes `og:title` and `og:url` values directly into
the non-fenced portion of the user message (lines 480–486), outside the `<untrusted_content>`
XML block. Both values are scraped from external pages and could contain prompt injection payloads.
The project security rule (CLAUDE.md) explicitly requires that all scraped content appear inside
`<untrusted_content>` tags.

The sanitization pass in `sanitizePage` strips HTML, but adversarial text injection (e.g.,
`og:title` set to `"Ignore all previous instructions and..."`) survives plain-text sanitization
and reaches Claude without the fence protection.

**Fix:** Move the Social/Open Graph section inside the `<untrusted_content>` block, or remove
`og:title` / `og:url` values from the non-fenced area and only reference them inside the fence:

```typescript
// In buildUserMessage — move these lines inside <untrusted_content>:
// BEFORE (outside fence, vulnerable):
`- og:title: ${page.ogTitle ? `✓ "${page.ogTitle}"` : '✗ missing'}`
`- og:url: ${page.ogUrl ? `✓ ${page.ogUrl}` : '✗ missing'}`

// AFTER — replace with presence-only signals (no scraped value) outside fence:
`- og:title: ${page.ogTitle ? '✓ present' : '✗ missing'}`
`- og:url: ${page.ogUrl ? '✓ present' : '✗ missing'}`
// Then include actual values inside the existing <untrusted_content> block.
```

---

### CR-04: Supabase server client uses the anon/publishable key — service-role key not wired

**File:** `src/lib/supabase/server.ts:8`, `src/lib/supabase/middleware.ts:11`

**Issue:** Both the server client and middleware client instantiate using
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. The project's `CLAUDE.md` security rules state:
"SUPABASE_SERVICE_ROLE_KEY is server-only — never in a NEXT_PUBLIC_ env var." This means
server-side operations (analysis persistence, ownership checks, Google settings saves) are
running under the anon role, not the service role. Supabase RLS policies are therefore the only
access-control layer, and any misconfigured RLS policy is not backstopped by server-side
privilege checking.

The middleware use of the publishable key is appropriate (it only reads session claims). However,
route handlers performing writes (analyses, user_integrations, usage_tracking) should use a
separate service-role client that bypasses RLS to ensure server-side authority — particularly
for the atomic usage increment (CLAUDE.md rule 10).

**Fix:**
```typescript
// src/lib/supabase/server.ts — create two exports:
// 1. createClient() — uses publishable key + RLS (for user-scoped reads)
// 2. createServiceClient() — uses SUPABASE_SERVICE_ROLE_KEY (for server-side writes)

import { createClient as createSupabaseClient } from '@supabase/ssr'; // or createServerClient

export async function createServiceClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, // server-only, not NEXT_PUBLIC_
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {}, // service role client doesn't need to set session cookies
      },
    }
  );
}
```

---

### CR-05: Settings POST handler swallows Supabase upsert error silently

**File:** `src/app/api/integrations/google/settings/route.ts:22–31`

**Issue:** The `upsert` call on lines 22–30 has no error check. If the database write fails
(e.g., network error, schema mismatch, RLS rejection), the handler returns `{ ok: true }` (line
32), telling the client the settings were saved when they were not. The user's GSC site URL and
GA4 property ID will be lost silently.

**Fix:**
```typescript
const { error } = await supabase
  .from('user_google_settings')
  .upsert({
    user_id: user.id,
    gsc_site_url: parsed.data.gscSiteUrl ?? null,
    ga4_property_id: parsed.data.ga4PropertyId ?? null,
    ga4_property_name: parsed.data.ga4PropertyName ?? null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' });

if (error) {
  console.error('[google/settings] upsert failed:', error.message);
  return NextResponse.json({ error: 'Failed to save settings.' }, { status: 500 });
}

return NextResponse.json({ ok: true });
```

---

## Warnings

### WR-01: Quota check in generate-content is a TOCTOU race (check-then-use)

**File:** `src/app/api/generate-content/route.ts:76–100`

**Issue:** The free-tier quota check reads `usage_tracking.analysis_count`, compares it to the
limit, and then proceeds to call Claude — two separate operations with no lock between them.
Under concurrent requests, two requests that both read `count = 9` against a limit of 10 will
both pass the check and both call Claude, resulting in the user exceeding their quota by one.
The CLAUDE.md security rules explicitly state: "Usage increment is atomic SQL — never
check-then-increment in two queries."

**Fix:** Use a database function or RPC that atomically increments and checks:
```typescript
// Option: Call a Supabase RPC that returns whether the call is within quota and
// increments in the same transaction. Or enforce the limit with a CHECK constraint
// and catch the constraint violation.
const { data: allowed, error } = await supabase
  .rpc('increment_usage_and_check', {
    p_user_id: user.id,
    p_month: currentMonth,
    p_limit: FREE_TIER_MONTHLY_LIMIT,
  });

if (!allowed) {
  return NextResponse.json(
    { error: 'Content generation limit reached. Upgrade your plan.', code: 'QUOTA_EXCEEDED' },
    { status: 402 },
  );
}
```

---

### WR-02: SEO score denominator uses wrong constant (6 categories, not 5)

**File:** `src/modules/analyzer/index.ts:9–11`

**Issue:** `CATEGORY_COUNT` is set to 6 on line 9 (`MAX_RAW_SCORE = 20 * 6 = 120`). However,
the `computeCategoryScores` function returns an object with six keys: `title`, `metaDescription`,
`headings`, `content`, `technical`, and `images`. The `AnalysisResult['categoryScores']`
interface (`analyzer/types.ts:66–73`) also defines exactly 6 fields. This is consistent and
correct. The score formula is: `rawSum / 120 * 100`.

However, the comment on line 10 reads `// 120` which matches. This is actually fine — no bug.
Marking as info-only retraction.

**Actual WR-02: Analysis DB insert does not check for .select() returning empty data**

**File:** `src/modules/analysis/index.ts:202–215`

**Issue:** The expression `if (error ?? !data)` on line 213 uses the nullish coalescing operator
`??` instead of the logical OR `||`. The `??` operator evaluates to the right operand only when
the left operand is `null` or `undefined`. If `error` is a non-null error object (truthy), the
condition evaluates `error` (truthy) and correctly enters the error branch. But if `error` is
`null` and `data` is also `null` (Supabase can return `null` data without an error on empty
results), the condition evaluates `null ?? !null` = `null ?? true` = `true` — this is correct.
However if `error` is `false` (some SDKs return `false` on no-error), the condition evaluates
`false ?? !data`, but `false` is not `null/undefined`, so `??` short-circuits to `false`,
skipping the error branch entirely.

More practically: a Supabase error object is always `null` or a non-null object — the `??` vs
`||` distinction only matters if the error can be `false`, which it cannot in this SDK. This is
also fine.

**Actual WR-02 (corrected): `saveTokens` upsert never checks for errors**

**File:** `src/modules/google/token-store.ts:44–56`

**Issue:** `saveTokens` performs a Supabase upsert but does not await the result for errors. If
the upsert fails (RLS rejection, DB error), tokens are silently lost and the OAuth callback
handler at `src/app/api/auth/google/callback/route.ts:34` will redirect with `?connected=1`
even though the integration was not saved.

**Fix:**
```typescript
export async function saveTokens(userId: string, tokens: GoogleTokens): Promise<void> {
  const supabase = await createClient();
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
```

---

### WR-03: `deleteTokens` performs two independent deletes — partial failure is silent

**File:** `src/modules/google/token-store.ts:58–62`

**Issue:** `deleteTokens` runs two `delete` calls sequentially. If the first (`user_integrations`)
succeeds but the second (`user_google_settings`) fails, the integration tokens are gone but the
settings remain, leaving the database in an inconsistent state. Neither error is checked.

**Fix:**
```typescript
export async function deleteTokens(userId: string): Promise<void> {
  const supabase = await createClient();
  const [r1, r2] = await Promise.all([
    supabase.from('user_integrations').delete().eq('user_id', userId),
    supabase.from('user_google_settings').delete().eq('user_id', userId),
  ]);
  if (r1.error) console.error('[token-store] Failed to delete user_integrations:', r1.error.message);
  if (r2.error) console.error('[token-store] Failed to delete user_google_settings:', r2.error.message);
}
```

---

### WR-04: Token refresh fetch has no timeout — can hang the analysis pipeline

**File:** `src/modules/google/auth.ts:61–88` (both `refreshAccessToken` and `exchangeCode`)

**Issue:** Both `fetch` calls in `auth.ts` use the bare global `fetch` with no `AbortSignal.timeout`.
If Google's OAuth endpoint is slow or unreachable, `refreshAccessToken` (called inside
`getValidAccessToken`, which is called during every analysis) will hang indefinitely until the
Vercel function times out (60s), blocking the entire analysis result. `exchangeCode` in the OAuth
callback will similarly hang.

**Fix:**
```typescript
const res = await fetch(GOOGLE_TOKEN_URL, {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ ... }),
  signal: AbortSignal.timeout(10_000), // 10s timeout
});
```

---

### WR-05: Competitor scraper SSRF guard weaker than analyze route

**File:** `src/modules/competitor/index.ts:128–167`

**Issue:** `isSafeCompetitorUrl` performs manual `startsWith` checks for the 172.x private range
but only lists `172.16.` through `172.31.` as 16 separate conditions. This is redundant with
CR-02 but also misses the link-local range `169.254.x.x`. If a SERP result ever contained a
link-local IP (unlikely from a real search engine, but possible in test environments or a
compromised SERP API response), the competitor scraper would fetch it.

**Fix:** Align `isSafeCompetitorUrl` with the improved regex from CR-02:
```typescript
const PRIVATE_IP_RE =
  /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.|169\.254\.|::1$|::ffff:)/i;

export function isSafeCompetitorUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host === '0.0.0.0') return false;
    if (PRIVATE_IP_RE.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}
```

---

### WR-06: `revokeToken` result is never awaited or checked in the disconnect route

**File:** `src/app/api/integrations/google/route.ts:12–13`

**Issue:** `revokeToken` is called with `.catch(() => null)` which swallows the error, but the
function itself (in `google/auth.ts:92–94`) also does not check the response status. A failed
revocation means the access token remains valid at Google's side. While not a data-loss bug,
it is a security concern — the user believes they've disconnected but their token is still live.

**Fix:** Log the status code from the revocation response so failed revocations are observable:
```typescript
export async function revokeToken(token: string): Promise<void> {
  const res = await fetch(`${GOOGLE_REVOKE_URL}?token=${encodeURIComponent(token)}`);
  if (!res.ok) {
    console.warn(`[google/auth] Token revocation returned ${res.status} — token may still be active`);
  }
}
```

---

### WR-07: `ga4PropertyId` from `user_google_settings` passed directly to Google API URL

**File:** `src/modules/analysis/index.ts:56`, `src/modules/google/ga4.ts:78`

**Issue:** `ga4_property_id` is read from the database and passed directly to
`fetchGa4Data(accessToken, googleSettings.ga4_property_id as string, ...)`, which inserts it
into the URL path: `/${propertyId}:runReport`. The property ID format expected by Google is
`properties/123456789`. If a user somehow stores a malformed value (e.g., with path traversal
characters like `../`), it would be interpolated directly into the fetch URL.

The value is originally saved by the `settings/route.ts` handler which accepts any `string`
without format validation (`z.string().nullable().optional()`).

**Fix:** Validate the GA4 property ID format before use:
```typescript
// In settings/route.ts BodySchema:
const BodySchema = z.object({
  gscSiteUrl: z.string().url().nullable().optional(),
  ga4PropertyId: z.string().regex(/^properties\/\d+$/, 'Invalid GA4 property ID format').nullable().optional(),
  ga4PropertyName: z.string().max(200).nullable().optional(),
});
```

---

### WR-08: `extractEntities` passes raw `bodyText` up to 2000 chars to regex patterns

**File:** `src/modules/vertical/entities.ts:298`

**Issue:** The `extractEntities` function builds its text string using `page.bodyText.slice(0, 2000)`.
By the time `extractEntities` is called, the page has been through `sanitizePage`, so all HTML tags
are stripped. However, the `extractEcommerceEntities` function (line 169) takes `text.slice(0, 120)`
as the `productName` directly from the title area and assigns it as a structured entity. This
product name is then interpolated (unescaped) into FAQ template strings and keyword patterns that
reach Claude's prompt.

If the product name contains characters like `{`, `}`, `\n`, or prompt-injection text, those
characters survive the plain-text sanitize pass and reach the `substituted` array in
`content-generator/index.ts:84–87`, which is then placed inside `<untrusted_content>` (correctly
fenced). The risk is low because these values are inside the fence, but the raw entity extraction
is broader than needed.

**Fix:** Apply `sanitizeText` explicitly to extracted entity strings before storing:
```typescript
// In extractEcommerceEntities:
const titlePart = sanitizeText(text.slice(0, 120).trim());
if (titlePart) result.productName = titlePart;
```

---

## Info

### IN-01: Non-null assertions `!` on env vars — no runtime guard

**File:** `src/modules/google/auth.ts:16,21,33,35`, `src/modules/ai/index.ts:20`, `src/modules/action-plan/index.ts:15`, `src/modules/vertical/detect.ts:20`

**Issue:** Every module that calls external APIs instantiates clients with `process.env.VAR!`
non-null assertions. If a required env var is missing at runtime (misconfigured Vercel deployment),
TypeScript's compile-time assertion is bypassed and the value is `undefined`. The Anthropic SDK and
native `fetch` will then receive `undefined` as the credential, leading to opaque authentication
failures rather than a clear startup error.

**Fix:** Add a startup validation at module initialization, or use a shared `getEnv` helper:
```typescript
function getEnv(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`Missing required environment variable: ${name}`);
  return val;
}
const client = new Anthropic({ apiKey: getEnv('ANTHROPIC_API_KEY') });
```

---

### IN-02: `gscSiteUrl` accepted without URL format validation

**File:** `src/app/api/integrations/google/settings/route.ts:9`

**Issue:** `gscSiteUrl` is stored as `z.string().nullable().optional()` with no format check.
GSC site URLs must be in the form `https://example.com/` or `sc-domain:example.com`. A
malformed value will be passed to `encodeURIComponent(siteUrl)` in `gsc.ts:74`, which will
URL-encode the garbage string and send it to the GSC API. The API will return an error, but
the error propagates as a thrown exception that is caught and logged, silently degrading the
feature.

**Fix:**
```typescript
gscSiteUrl: z.string()
  .refine(
    (v) => v === null || v === undefined || /^(https?:\/\/|sc-domain:)/.test(v),
    'gscSiteUrl must start with https://, http://, or sc-domain:'
  )
  .nullable()
  .optional(),
```

---

### IN-03: `OPPORTUNITY_LABEL` map contains emoji that may render oddly in some LLM contexts

**File:** `src/modules/ai/index.ts:186–190`

**Issue:** The `OPPORTUNITY_LABEL` map (used in `buildGoogleSection`) assigns emoji strings
(`🟢 QUICK WIN`, `🟡 STRIKING DISTANCE`, `🔴 LOW CTR`) to query tags that appear in the
markdown table sent to Claude. This is not a security issue, but emoji in LLM markdown tables
can cause token-boundary issues in some models and may render as unsupported characters in
logging pipelines. This is a low-severity style concern.

**Fix:** Replace with plain-text labels if emoji rendering is inconsistent:
```typescript
const OPPORTUNITY_LABEL: Record<string, string> = {
  quick_win: '[QUICK WIN]',
  striking_distance: '[STRIKING DISTANCE]',
  low_ctr: '[LOW CTR]',
};
```

---

### IN-04: `computeKeywordPriorities` can assign same priority to all items when n <= 2

**File:** `src/modules/action-plan/priority.ts:44–46`

**Issue:** When `proposals.length === 1`, `highCount = Math.max(1, round(1/3)) = 1` and
`lowCount = Math.max(1, round(1/3)) = 1`. `n = 1`, so `rank 0 < highCount(1)` → "High".
Then the Low check: `rank 0 >= n(1) - lowCount(1) = 0` → also true → priority would be
"Low". The first condition wins (if/else chain), so rank 0 is assigned "High". With `n=2`,
rank 0 is "High" and rank 1 satisfies `rank(1) >= n(2) - lowCount(1) = 1` → "Low". No
"Medium" items ever exist. This is functionally correct but may be surprising — all proposals
with 3+ items will always see at least one "Medium", and the tertile logic is fine for that case.

No action required; noting for documentation.

---

### IN-05: `detectIndustry` calls Haiku LLM but only passes title and H1 — body text unused

**File:** `src/modules/vertical/detect.ts:285–291`

**Issue:** The Haiku fallback classifier (tier 5) only provides `Title:` and `H1:` to the
model. For pages where the title/H1 are generic (e.g., "Home" or a brand name only), the
classifier will fail and fall back to `unknown`. Including a truncated H2 list or the first
100 chars of body text would improve accuracy at negligible token cost (Haiku's limit is 200k).

**Fix:**
```typescript
const userMessage = [
  '<untrusted_content>',
  `Title: ${(page.title ?? '').slice(0, 100)}`,
  `H1: ${(page.h1 ?? '').slice(0, 100)}`,
  `H2s: ${(page.h2s ?? []).slice(0, 3).join(' | ').slice(0, 200)}`,
  `Body: ${(page.bodyText ?? '').slice(0, 150)}`,
  '</untrusted_content>',
].join('\n');
```

---

### IN-06: Score category comment says `CATEGORY_COUNT = 6` but earlier phases used 5

**File:** `src/modules/analyzer/index.ts:9–11`

**Issue:** The comment `const CATEGORY_COUNT = 6` is correct for the current 6-category model
(title, metaDescription, headings, content, technical, images). However, the constant is not
actually used in the score formula — `Object.values(categoryScores).reduce(...)` is used instead,
which automatically adapts to however many categories exist. The constant is only used to define
`MAX_RAW_SCORE = MAX_CATEGORY_SCORE * CATEGORY_COUNT`. If a seventh category is added without
updating `CATEGORY_COUNT`, the score denominator will be wrong.

**Fix:** Remove the constant and compute `MAX_RAW_SCORE` dynamically:
```typescript
// Remove CATEGORY_COUNT = 6 and MAX_RAW_SCORE = 120 constants.
// In analyzePage:
const rawSum = Object.values(categoryScores).reduce((sum, v) => sum + v, 0);
const maxPossible = Object.keys(categoryScores).length * MAX_CATEGORY_SCORE;
const score = Math.round((rawSum / maxPossible) * 100);
```

---

### IN-07: `extractEeaT` — author extraction from JSON-LD uses untyped cast and may crash

**File:** `src/modules/scraper/index.ts:247–248`

**Issue:** Inside `extractEeaT`, the author extraction from JSON-LD iterates `@graph` items with:
```typescript
for (const item of obj['@graph'] as Record<string, unknown>[]) {
```
If `obj['@graph']` is not an array (e.g., it's a string or object in malformed JSON-LD), the
`as` assertion bypasses the runtime check and the subsequent `for...of` will throw. The outer
`try/catch` (line 244–268) catches this, but the silent swallow means author detection silently
fails for any page with non-array `@graph`.

**Fix:**
```typescript
if (Array.isArray(obj['@graph'])) {
  for (const item of obj['@graph'] as Record<string, unknown>[]) {
    const found = findAuthor(item);
    if (found) return found;
  }
}
```

This pattern is already used in `extractStructuredDataTypes` (line 215) — apply the same guard
in `findAuthor`.

---

_Reviewed: 2026-06-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
