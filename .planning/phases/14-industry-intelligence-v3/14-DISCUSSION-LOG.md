# Phase 14: Industry Intelligence v3 - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-02
**Phase:** 14-industry-intelligence-v3
**Areas discussed:** Education scope, Finance scope, Local subtypes architektura, Sygnały detekcji

---

## Education scope

| Option | Description | Selected |
|--------|-------------|----------|
| Głównie lokalne | Szkoły językowe, korepetytorzy, prywatne szkoły w mieście. localSeoRequired: true | |
| Kursy online | Platformy e-learning, bootcampy. localSeoRequired: false | |
| Oba — subtype local vs online | Dwa subtypes z osobnymi benchmarkami i FAQ templates | ✓ |

**User's choice:** Oba subtypes — `local_education` i `online_education`
**Notes:** Trust signals = akredytacje i kwalifikacje nauczycieli (MEN certifications)

---

## Finance scope

| Option | Description | Selected |
|--------|-------------|----------|
| Usługi finansowe lokalne | Doradca kredytowy, biuro rachunkowe, kancelaria podatkowa. localSeoRequired: true | ✓ |
| Fintech / produkty finansowe | Pożyczki online, portalele porównawcze. localSeoRequired: false | |
| Oba — subtype local vs digital | Dwa subtypes: local_finance i digital_finance | |

**User's choice:** Lokalne usługi finansowe
**Notes:** Finance to YMYL — playbook zawiera sygnały E-E-A-T: licencje KNF, certyfikaty, strona About z credentials

---

## Local subtypes architektura

| Option | Description | Selected |
|--------|-------------|----------|
| Mapa subtypów w local-service.ts | LOCAL_SERVICE_SUBTYPES: Record<string, IndustryPlaybook> w jednym pliku | ✓ |
| Osobne pliki (dental.ts, salon.ts, plumbing.ts) | Wzorzec jak healthcare.ts — więcej plików | |

**User's choice:** Mapa subtypów w `local-service.ts`

| Option | Description | Selected |
|--------|-------------|----------|
| dental + salon + plumbing | Trzy najbardziej różniące się od siebie | ✓ |
| dental + salon + auto_repair | Mechanik zamiast hydraulika | |
| dental + plumbing + cleaning | Dental, hydraulik, sprzątanie | |

**User's choice:** `dental` + `salon` + `plumbing`

---

## Sygnały detekcji

| Option | Description | Selected |
|--------|-------------|----------|
| EducationalOrganization + Course + CollegeOrUniversity | Trzy główne typy schema.org | ✓ |
| Szersze pokrycie: +School +EducationEvent | Dodatkowe typy | |

**User's choice:** EducationalOrganization + Course + CollegeOrUniversity → `'education'`

| Option | Description | Selected |
|--------|-------------|----------|
| FinancialService + Bank + InsuranceAgency | Pokrywa większość lokalnych usług finansowych | ✓ |
| Szersze: +AccountingService +LoanOrCredit | Biura rachunkowe i pożyczki | |

**User's choice:** FinancialService + Bank + InsuranceAgency → `'finance'`

| Option | Description | Selected |
|--------|-------------|----------|
| Keyword heuristics w detect.ts | DENTAL_KEYWORDS, SALON_KEYWORDS, PLUMBING_KEYWORDS | ✓ |
| Schema.org + keywords | Dentist już mapowany na healthcare — konflikt | |

**User's choice:** Keyword heuristics — wzorzec identyczny jak HEALTHCARE_KEYWORDS w Phase 13

---

## Deferred Ideas

- `auto_repair` i `cleaning` subtype playbooks — Phase 15+
- `online_education` platform-specific signals — Phase 15+
- `finance` digital subtype (fintech) — Phase 15+
- Multi-language playbook support — post-v2
