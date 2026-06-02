# Phase 13: Industry Intelligence v2 — Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-02
**Phase:** 13-industry-intelligence-v2
**Areas discussed:** Industry taxonomy

---

## Industry taxonomy

### Q1: Should restaurant and legal become top-level Industry types?

| Option | Description | Selected |
|--------|-------------|----------|
| Promote to top-level Industry types | Add 'restaurant' and 'legal_service' to the Industry union. Each gets its own playbook. | ✓ |
| Stay as local_service subtypes with deeper playbooks | Keep local_service as umbrella, add subtype-aware branching. | |

**User's choice:** Promote to top-level Industry types
**Notes:** Restaurant and legal have sufficiently distinct SEO signals (cuisine type, reservation keywords, attorney accreditation, practice area) that they deserve separate types.

---

### Q2: Which 4 industries to build? (ROADMAP vs existing stubs)

| Option | Description | Selected |
|--------|-------------|----------|
| ROADMAP wins: healthcare, legal, restaurant, saas | Build what ROADMAP says. Remove/ignore education and finance stubs. | ✓ |
| Stubs win: healthcare, education, saas, finance | Build what type stubs prepared. | |
| All 6: build all | Build all 6 industries. Doubles scope. | |

**User's choice:** ROADMAP wins — build healthcare, legal_service, restaurant, saas
**Notes:** These 4 are highest-traffic verticals with most differentiated SEO signals.

---

### Q3: What happens to education and finance stubs?

| Option | Description | Selected |
|--------|-------------|----------|
| Keep as stubs — no playbook, just type union entries | Minimal diff. Stays reserved in type system. | ✓ |
| Remove them entirely | Clean up types.ts to only list industries with playbooks. | |

**User's choice:** Keep as stubs
**Notes:** No breaking changes; stubs reserved for future phases.

---

## Claude's Discretion

- Benchmark data shape (added optional `benchmarks?` field to IndustryPlaybook)
- Benchmark data in Action Plan (injected into existing Industry Context prompt section, no new UI)
- Entity extraction interfaces per new industry
- Keyword heuristic word lists
- FAQ template count (target 4–6 per playbook)

## Deferred Ideas

- education and finance full playbooks — Phase 14+
- Subtype-aware branching within local_service — Phase 14+
- Multi-language playbook support — post-v2
