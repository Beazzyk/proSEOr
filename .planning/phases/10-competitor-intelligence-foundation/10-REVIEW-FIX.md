---
phase: 10-competitor-intelligence-foundation
fixed_at: 2026-06-02T01:38:00Z
review_path: .planning/phases/10-competitor-intelligence-foundation/10-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 10: Code Review Fix Report

**Fixed at:** 2026-06-02T01:38:00Z
**Source review:** `.planning/phases/10-competitor-intelligence-foundation/10-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (1 Critical, 4 Warning)
- Fixed: 5
- Skipped: 0

---

## Fixed Issues

### CR-01: `isSafeCompetitorUrl` accepts `file:` and `javascript:` URLs

**Files modified:** `src/modules/competitor/index.ts`
**Commit:** `082a62f`
**Applied fix:** Moved the protocol allowlist check (`!== 'https:' && !== 'http:'`) to the very top of `isSafeCompetitorUrl`, before the IP blocklist, so non-HTTP protocols fail fast rather than relying on the end-of-function return. Added `host === '0.0.0.0'` (non-routable meta-address that can map to loopback on some systems) and `host === ''` (empty hostname from e.g. `file:///etc/hosts`) to the blocklist.

---

### WR-01: `buildSerpQueries` — `serviceName` always equals `serviceType` (dead token)

**Files modified:** `src/modules/competitor/index.ts`
**Commit:** `082a62f`
**Applied fix:** Commented out the `'{service_name} {location}'` template in `INDUSTRY_SERP_TEMPLATES.local_service`. `LocalServiceEntities` has no distinct `serviceName` field, so the fallback used `serviceType` for both tokens — producing an identical duplicate query that wasted a SerpAPI call slot. The comment explains the template should be restored once the type exposes a real `serviceName`.

---

### WR-02: OTA aggregator domains crowd out direct competitor sites in hospitality scoring

**Files modified:** `src/modules/competitor/index.ts`, `tests/unit/competitor.test.ts`
**Commit:** `082a62f` (source), `27325fe` (test update)
**Applied fix:** Inverted the hospitality URL scoring tiers. OTA aggregators (`booking.com`, `airbnb.com`, etc.) now receive `urlScore = 20` (was 60). Direct competitor sites whose hostname or first path segment contains an accommodation keyword now receive `urlScore = 60` (was 40). Unknown hospitality sites receive `urlScore = 40` (was 20). This ensures direct-competitor apartment websites rank above aggregators. The unit test that previously asserted `booking.com` score `>= 90` was updated to assert `< 70` (still `>= 40`, above the relevance threshold) to reflect the correct design intent.
**Status:** fixed: requires human verification (logic scoring rebalance — verify OTA sites still surface when no direct competitors are found)

---

### WR-03: `detectFaq` — `/\bA:/` pattern produces false positives

**Files modified:** `src/modules/competitor/index.ts`
**Commit:** `082a62f`
**Applied fix:** Replaced `/\bQ:/` and `/\bA:/` with `/(?:^|\n)\s*Q:/m` and `/(?:^|\n)\s*A:/m`. The new patterns use the multiline flag and require `Q:` / `A:` to appear at the start of a line (optionally preceded by whitespace), preventing false matches on text like "Category A: items" or "Plan A: execute now". All existing FAQ detection tests continue to pass.

---

### WR-04: `imageAltCount` formula relies on undocumented `ImageStats` exclusivity contract

**Files modified:** `src/modules/competitor/index.ts`
**Commit:** `082a62f`
**Applied fix:** Added a two-line comment above the `imageAltCount` computation explaining that `missingAlt` (no alt attribute) and `emptyAlt` (alt="" present) are mutually exclusive per the `ImageStats` contract, so subtracting both correctly yields images with non-empty alt text. This prevents a future maintainer from accidentally double-counting or changing scraper semantics without realizing the impact.

---

_Fixed: 2026-06-02T01:38:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
