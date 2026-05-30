# ProSEOr — Claude Design Brief

## Co to jest

**ProSEOr** — SaaS do analizy SEO oparty na AI. Użytkownik wkleja URL strony, system ją scrape'uje i Claude AI zwraca: wynik SEO 0–100, listę problemów (Critical/Warning/Info) oraz przepisane title tag, meta description i H1 z uzasadnieniem.

Stack: Next.js 15, TypeScript, Tailwind CSS 4, shadcn/ui, Supabase auth.

---

## Zadanie dla Claude Design

Przeprojektuj UX/UI aplikacji ProSEOr. Chcemy nowoczesny, profesjonalny wygląd w stylu SaaS (inspiracje: Linear, Vercel Dashboard, Raycast). Ciemny motyw preferowany, ale akceptujemy też jasny z dobrym kontrastem.

**Każdy ekran dostarcz jako osobny, gotowy kod React + Tailwind.** Kod musi być samodzielny (mock data wbudowane) — nie importuje zewnętrznych modułów poza React i ikonami lucide-react.

---

## Ekrany do przeprojektowania (7 ekranów + 4 komponenty)

---

### EKRAN 1 — Landing Page (`/`)

**Obecny kod:**
```tsx
// Navbar sticky z logo + przyciskami "Log in" i "Get started free"
// Hero: badge "Powered by Claude AI", H1 "Fix your SEO in 30 seconds, not 3 hours"
// Subheadline + dwa CTA buttons
// Social proof strip: "No credit card required", "Instant results", "Prompt injection hardened", "Built on Next.js 15"
// Features grid 2x2: Deep Page Crawl, SEO Score & Issues, AI-Powered Rewrites, Full History
// How it works: 4 kroki numerowane 01-04
// Final CTA section
// Footer
```

**Co poprawić:**
- Hero powinien mocniej pokazywać value proposition — może mockup screenshota dashboardu w tle/obok tekstu
- Features grid — więcej wizualnych akcentów, ikonki, gradients
- How it works — timeline zamiast grid, bardziej storytelling
- Ogólnie: więcej whitespace, lepsze typografia hierarchy, subtle animations (CSS only, bez framer-motion)
- CTA buttons wyróżnione, primary button z gradient lub mocnym kolorem

---

### EKRAN 2 — Login Page (`/login`)

**Obecny kod:**
```tsx
// Centered card, max-w-[400px]
// Logo "ProSEOr" nad kartą
// Card z: tytułem "Sign in to your account", email input, password input, submit button "Sign in to ProSEOr"
// Link do signup
// Obsługa błędów przez toast
```

**Co poprawić:**
- Split layout: lewa połowa — branding/value prop, prawa połowa — formularz
- Albo minimalistyczny centered z lepszym visual design (subtle background pattern/gradient)
- Logo bardziej brandingowe
- Password toggle (show/hide)
- Lepsze error states na inputach (czerwona ramka + ikona)
- Przycisk submit z loading state (spinner w środku)

---

### EKRAN 3 — Signup Page (`/signup`)

**Obecny kod:**
```tsx
// Identyczna struktura jak login
// Tytuł "Create your account", email, password, button "Create account"
// Link do login
```

**Co poprawić:**
- Identyczne wymagania co login
- Ewentualnie dodać listę benefitów po prawej ("Free to start", "Instant AI analysis", "Full history")
- Password strength indicator (opcjonalnie)

---

### EKRAN 4 — Dashboard Layout + Sidebar

**Obecny kod:**
```tsx
// Sidebar 240px szerokości, h-screen, border-right
// Logo "ProSEOr" z ikoną BarChart2 (56px height)
// Nav: dwa linki — "Analysis" (BarChart2 icon) i "History" (History icon)
// Separator
// "New Analysis" CTA button (pełna szerokość)
// Separator
// User section: Avatar z inicjałem, email, logout button
// Main content: flex-1, overflow-auto, p-8
```

**Co poprawić:**
- Sidebar bardziej dopracowany — active state dla aktualnego linka (bold + background highlight + accent border po lewej)
- Logo bardziej charakterystyczne — może gradient text lub custom logotype
- User section — bardziej kompaktowy, dropdown zamiast inline logout
- Sidebar collapse na mobile (hamburger)
- Main content area — subtelny background pattern lub gradient u góry
- Top bar z breadcrumb lub page title (opcjonalnie)

---

### EKRAN 5 — Analyze Page (`/dashboard/analysis`) — formularz

**Obecny kod:**
```tsx
// H1 "Analyze a Page", subtitle
// Input "Page URL" z placeholderem
// Toggle "Advanced options" (chevron icon)
// Ukryte: "Target keyword (optional)"
// Button "Analyze Page" (pełna szerokość)
// Loading state: spinner + "Analyzing your page…" + "This may take up to 30 seconds."
```

**Co poprawić:**
- Formularz powinien być centralnym elementem — duży, prominentny input URL
- Może hero-style layout z opisem nad formularzem
- Input URL — większy font, wyraźniejszy focus state, ikona URL/link po lewej
- Button "Analyze Page" — bardziej wyróżniony, może gradient, może z animacją przy hover
- Loading state — bardziej engaging: progress steps ("Fetching page...", "Analyzing SEO...", "Generating AI rewrites...") z animowanymi checkmarks lub pulsing dots
- Advanced options — bardziej elegant toggle
- Przykładowe URL-e jako quick-fill chips pod inputem (opcjonalnie)

---

### EKRAN 6 — Results Page (`/dashboard/analysis/[id]`)

**To najważniejszy ekran aplikacji.**

**Obecny kod:**
```tsx
// H1 = URL strony (truncated)
// Data analizy
//
// Sekcja "SEO Score":
//   - Okrąg 128x128px z liczbą (kolorowany: zielony ≥80, amber 60-79, czerwony <60)
//   - Delta vs poprzednia analiza (+/- N)
//   - 5 progress barów kategorii: Title (0-20), Meta Description (0-20),
//     Headings (0-20), Content (0-20), Technical (0-20)
//
// Sekcja "Issues (N)":
//   - Pogrupowane: Critical → Warning → Info
//   - Każdy issue: [field] [message] z kolorowym tłem
//
// Sekcja "AI-Optimized Rewrites":
//   - 3 karty: Title Tag, Meta Description, H1 Heading
//   - Każda karta: "Current" (szare tło) vs "AI Optimized" (białe tło + border)
//   - AI Optimized: tekst + reasoning (italic, szary)
//   - Copy button (Copy/Copied! z checkmark)
```

**Co poprawić:**
- Layout 2-kolumnowy: lewa kolumna (sticky) = score + categories + issues summary, prawa = szczegóły i rewrites
- Score circle — bardziej impaktowy, może SVG arc/ring zamiast CSS border-radius
- Category bars — animowane fill przy wejściu na stronę (CSS animation)
- Issues — ikony przy severity (XCircle dla Critical, AlertTriangle dla Warning, Info dla Info)
- RewriteCard — side-by-side (lewa: oryginał, prawa: AI wersja) zamiast górna/dolna
- Copy button — wyróżniony, z zielonym flash po kliknięciu
- Ogólny feeling: "raport" który chce się czytać, nie formularz danych
- Overall summary od Claude (pole `overallSummary`) — wyeksponowane na górze jako pull-quote lub highlighted box

---

### EKRAN 7 — History Page (`/dashboard/history`)

**Obecny kod:**
```tsx
// H1 "Analysis History" + "New Analysis" button
// Lista: każdy wiersz = URL (truncated) + data + badge z wynikiem (kolorowany)
// Empty state: "No analyses yet." + CTA button
// Paginacja: Previous/Next buttons + "Page X of Y"
```

**Co poprawić:**
- Lista jako cards zamiast plain list — więcej powietrza, lepszy hover state
- Badge z wynikiem — bardziej wyróżniony, może z małym color indicator circle
- Data — relative time ("2 days ago") + absolute po hover (tooltip)
- Empty state — ilustracja lub większy, bardziej zachęcający CTA
- Paginacja — bardziej numerowana (1, 2, 3... zamiast Previous/Next)
- Ewentualnie mini search/filter po URL

---

## Komponenty standalone do przeprojektowania

### KOMPONENT A — ScoreBadge

**Props:**
```typescript
score: number           // 0-100
categoryScores: {
  title: number         // 0-20
  metaDescription: number  // 0-20
  headings: number      // 0-20
  content: number       // 0-20
  technical: number     // 0-20
}
previousScore?: number  // jeśli podany, pokazuje delta
```

**Mock data do użycia:**
```
score: 67
categoryScores: { title: 15, metaDescription: 10, headings: 15, content: 12, technical: 15 }
previousScore: 54
```

---

### KOMPONENT B — IssuesList

**Props:**
```typescript
issues: Array<{
  id: string
  severity: 'Critical' | 'Warning' | 'Info'
  field: string
  message: string
}>
```

**Mock data do użycia:**
```
[
  { id: '1', severity: 'Critical', field: 'title', message: 'Title tag is missing' },
  { id: '2', severity: 'Critical', field: 'meta', message: 'Meta description is empty' },
  { id: '3', severity: 'Warning', field: 'content', message: 'Page has fewer than 300 words (thin content)' },
  { id: '4', severity: 'Warning', field: 'headings', message: 'No H2 subheadings found' },
  { id: '5', severity: 'Info', field: 'title', message: 'Title length could be improved (currently 45 chars, optimal 50-60)' },
]
```

---

### KOMPONENT C — RewriteCard

**Props:**
```typescript
label: string     // "Title Tag" | "Meta Description" | "H1 Heading"
original: string  // obecna wersja
rewrite: string   // AI wersja
reasoning: string // uzasadnienie Claude
```

**Mock data do użycia (Title Tag):**
```
label: "Title Tag"
original: "Home - My Website"
rewrite: "SEO Optimization Tools for Small Business | ProSEOr"
reasoning: "Added primary keyword 'SEO optimization tools' at the start where search engines weight it most heavily, and included brand name at end for trust signals. Length is 52 chars — within the 50-60 optimal range."
```

---

### KOMPONENT D — AnalyzeForm (loading state)

Osobno zaprojektuj **loading state** tego komponentu — ten który się pokazuje podczas ~30s analizy. Obecnie to spinner + tekst. Zrób coś bardziej engaging:
- Steps/stages z animowanymi checkmarks: "Fetching page" ✓ → "Analyzing SEO signals" (spinning) → "Generating AI rewrites" (waiting)
- Może progress bar z estimated time
- Może fun copy ("Teaching Claude about your page SEO…")

---

## Techniczne ograniczenia (WAŻNE)

1. **Tailwind CSS 4** — używaj utility classes, NIE custom CSS files
2. **shadcn/ui dostępne komponenty:** Button, Badge, Card, CardHeader, CardContent, CardTitle, Input, Form, FormField, FormItem, FormLabel, FormControl, FormMessage, Avatar, AvatarFallback, Separator, Tooltip
3. **lucide-react** — dowolne ikony z tej biblioteki
4. **Bez framer-motion** — animacje tylko CSS (transition, animate-*, keyframes w Tailwind)
5. **Bez zewnętrznych obrazków** — używaj SVG inline lub emoji jako ilustracje
6. **'use client'** tylko tam gdzie jest interaktywność (useState, onClick)
7. **Zachowaj props interface** — komponenty muszą przyjmować te same propsy co opisane wyżej

---

## Styl wizualny

- **Inspiracje:** Linear.app, Vercel Dashboard, Raycast.com
- **Typografia:** clean sans-serif, dobre hierarchy (duże headingi, czytelny body)
- **Kolory:** preferujemy ciemny motyw (dark background, jasny tekst) LUB jasny z bardzo subtelnym tłem (slate-50/zinc-50) — NIE klasyczny biały korporacyjny
- **Akcent:** jeden wyróżniający kolor (np. indigo, violet, emerald) — nie za wiele kolorów
- **Spacing:** dużo powietrza, nie upychaj
- **Borders:** subtelne (border-border/50), zaokrąglone rogi (rounded-xl)
- **Cards:** subtle shadow lub border, NIE heavy box-shadow
- **Ikony:** tylko lucide-react, 16px lub 20px

---

## Priorytety

Jeśli masz ograniczony czas, w tej kolejności:

1. **Ekran 6 (Results)** — to core value aplikacji, użytkownik spędza tu najwięcej czasu
2. **Ekran 5 (Analyze form + loading state)** — first impression po zalogowaniu
3. **Ekran 4 (Sidebar/Layout)** — frame całego dashboardu
4. **Ekran 7 (History)** — powracający użytkownicy
5. **Ekran 1 (Landing)** — konwersja
6. **Ekran 2+3 (Auth)** — krótki kontakt

---

## Format odpowiedzi

Dla każdego ekranu/komponentu:
1. Krótkie uzasadnienie decyzji designerskich (2-3 zdania)
2. Gotowy kod TSX z Tailwind
3. Kod musi się renderować standalone z mock data wbudowanymi

Zacznij od **Ekranu 6 (Results Page)** bo tam jest najbardziej złożona struktura danych.
