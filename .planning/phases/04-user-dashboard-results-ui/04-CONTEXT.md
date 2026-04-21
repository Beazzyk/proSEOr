# Phase 4: User Dashboard & Results UI — Context

**Gathered:** 2026-04-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Build all user-facing UI on top of the working backend (Phases 1–3):
1. URL input form — submit triggers `POST /api/analyze`, show loading state
2. Results page — score, issues with severity, AI rewrites side-by-side, copy-to-clipboard
3. History page — list of past analyses with URL, date, score, score delta
4. Wire up the analysis skeleton page created in Phase 1 (`/dashboard/analysis`)

This phase makes the app usable by a real user. No new backend logic — only UI consuming existing APIs.

</domain>

<decisions>
## Implementation Decisions

### URL Input & Analysis Trigger
- **D-01:** `/dashboard/analysis` page (Phase 1 skeleton) becomes the active form. Enable the URL input and "Analyze Page" button (they were disabled in Phase 1).
- **D-02:** On submit, `POST /api/analyze` with `{ url }`. Show a full-page loading state (spinner + "Analyzing your page..." message) — not a blank screen (DASH-02).
- **D-03:** After successful response, navigate to `/dashboard/analysis/[id]` (the results page). Analysis ID comes from the API response.
- **D-04:** Optional target keyword field — show as collapsible "Advanced options" below URL input. If empty, analyzer infers keyword. Pass to API if provided (API accepts optional `targetKeyword?: string`).
- **D-05:** Error handling: display inline error message below form for scrape failures, network errors, and rate limit exceeded. Toast for unexpected errors.

### Results Page `/dashboard/analysis/[id]`
- **D-06:** Server Component — fetch analysis from Supabase directly (no client-side fetch). Use `requireAuth()` + query `analyses` table by `id` where `user_id = auth.uid()`.
- **D-07:** Score display: large circular score badge (0–100) with color coding: ≥80 green, 60–79 amber, <60 red. Category breakdown as horizontal bars.
- **D-08:** Issues list: grouped by severity (Critical first, then Warning, then Info). Each issue shows field name + message. Collapsible sections per severity group.
- **D-09:** AI rewrites section: side-by-side comparison for Title, Meta Description, H1. Left = original (from `extractedElements`), Right = AI rewrite. Copy button on the right panel.
- **D-10:** Copy-to-clipboard: `navigator.clipboard.writeText()`. Show "Copied!" toast on success (1.5s). Fallback: select + `document.execCommand('copy')` for HTTP contexts.
- **D-11:** Free tier paywall: if `subscription.plan === 'free'`, AI rewrites section shows blurred content with "Upgrade to Pro" CTA overlay. Score and issues always visible.
- **D-12:** Score delta: if user has a prior analysis for the same URL, show `+N` or `-N` badge next to score. Query `analyses` for most recent prior row with same URL.

### Analysis History `/dashboard/history`
- **D-13:** Server Component. Lists all analyses for current user, ordered by `created_at DESC`. Columns: URL (truncated), date, score, score delta vs previous for same URL.
- **D-14:** Pagination: 20 rows per page. Simple prev/next navigation. No infinite scroll for v1.
- **D-15:** "Re-analyze" button on each row — pre-fills the URL input and navigates to `/dashboard/analysis`.
- **D-16:** Empty state: friendly illustration + "Analyze your first page" CTA.

### Navigation
- **D-17:** Add "History" to the sidebar nav (below "Analysis"). Sidebar already built in Phase 1 — just add the nav item.
- **D-18:** Sidebar "New Analysis" CTA always navigates to `/dashboard/analysis` (clears any existing form state).

### Subscription Awareness (UI only — enforcement is Phase 5)
- **D-19:** Read subscription plan from Supabase `subscriptions` table in Server Components. If no row exists, treat as `free`.
- **D-20:** Show usage counter in sidebar: "3/10 analyses used this month" for free users. Hidden for paid users.

### Testing
- **D-21:** `tests/e2e/analysis-flow.spec.ts` — full E2E: login → enter URL → wait for results → verify score displayed → verify copy button works.
- **D-22:** `tests/e2e/history.spec.ts` — login → navigate to history → verify past analysis row shown.
- **D-23:** Unit tests for score color logic, issue grouping, copy fallback.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/REQUIREMENTS.md` — DASH-01 through DASH-07 are this phase's scope
- `.planning/ROADMAP.md` — Phase 4 goal and success criteria
- `.planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md` — visual design contract
- `.planning/phases/03-ai-engine-analysis-orchestrator/03-CONTEXT.md` — API contracts + FullAnalysisResult type
- `project-rules.md` — coding standards, module structure
- `src/components/sidebar.tsx` — extend for History nav item

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/app/dashboard/analysis/page.tsx` — Phase 1 skeleton with disabled form (enable and wire up)
- `src/components/sidebar.tsx` — add History nav item here
- `src/components/logout-button.tsx` — pattern for client components with Supabase
- `src/lib/supabase/server.ts` — async client for Server Component data fetching
- `src/modules/auth/index.ts` — `requireAuth()` for page-level auth guard

### Established Patterns
- Server Components for data fetching pages (no client-side fetch unless interactive)
- "use client" only for interactive components (forms, copy buttons, loading states)
- shadcn/ui components: Card, Button, Badge, Separator, Tooltip — already installed
- Tailwind 4.x class syntax

### Integration Points
- Results page consumes `FullAnalysisResult` from Phase 3 (stored in `analyses.result` JSONB)
- Phase 5 billing adds usage enforcement before `POST /api/analyze` — UI already handles the error response
- Phase 5 adds real subscription data — Phase 4 UI reads it from the same `subscriptions` table

</code_context>

<specifics>
## Specific Ideas

- Score badge: `w-32 h-32` circle with large score number + "/ 100" subtitle
- Use `cn()` utility from shadcn for conditional Tailwind classes on score color
- `FullAnalysisResult` type import from `src/modules/analysis/types.ts` (Phase 3 exports it)
- Results page slug: `/dashboard/analysis/[id]` where `id` is the `analyses.id` UUID

</specifics>

<deferred>
## Deferred Ideas

- Real-time analysis progress via SSE / WebSockets — v2
- PDF / CSV export of results — v2 (POWER-03)
- Bulk URL analysis — v2 (POWER-01)
- Analysis sharing (public link) — not in v1 requirements

</deferred>

---

*Phase: 04-user-dashboard-results-ui*
*Context gathered: 2026-04-21*
