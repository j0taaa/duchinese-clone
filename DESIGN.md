# HanziLane design system

A calm, editorial reading app: warm paper, ink text, a vermilion "seal" accent. Light and dark
themes are both first-class. All UI must work at 390px wide (no horizontal scroll) and at desktop.

## Tokens (app/globals.css) — never hardcode hex colors

Use Tailwind semantic classes backed by CSS variables:

| Purpose | Classes |
|---|---|
| Page background | `bg-background` (set on body already) |
| Cards / raised surfaces | `bg-card` or `bg-surface`, `border border-border`, `shadow-card`, hover `shadow-card-hover` |
| Wells / inset areas | `bg-surface-sunken` or `bg-muted` |
| Body text | `text-foreground`; secondary `text-ink-soft`; tertiary `text-muted-foreground` |
| Accent (brand) | `bg-primary text-primary-foreground`, `text-primary` |
| Soft accent (selected states, badges) | `bg-accent text-accent-foreground` |
| Status | `text-success`, `bg-success/10`, `text-destructive`, `bg-destructive/10`, `text-warning` |
| HSK levels | `<HskBadge level="3" />`, or `text-hsk-3 bg-hsk-3/10 ring-hsk-3/20` (1–6) |
| Focus | `focus-visible:ring-4 focus-visible:ring-ring/20 focus:border-ring` |

Opacity modifiers work on every token (`bg-primary/10`, `border-foreground/15`).
No gradients-as-decoration, no colored glow shadows, no `bg-white`, no `text-[#...]`.

## Type

- Root font size is the browser default (16px). Use the Tailwind scale (`text-xs` … `text-4xl`);
  never go below `text-xs` (except `text-[0.7rem]` for tiny badges/tab labels).
- UI font: Geist (`font-sans`, default). Chinese reading text and Chinese titles: `font-reading`
  (Noto Serif SC). Numbers in stats: `tabular-nums`.
- Headings: `font-semibold tracking-tight`. Page title `text-3xl sm:text-4xl`, section `text-xl`.

## Shape & spacing

- Radius: cards `rounded-2xl`, inner tiles `rounded-xl`, inputs/buttons/chips `rounded-full`
  (multiline inputs `rounded-xl`).
- Containers: wrap page content in `<PageContainer>` (`components/page.tsx`): `max-w-6xl`, `px-4 sm:px-6`,
  and bottom padding for the mobile tab bar. `width="narrow"` for forms/settings.
- Sections separated by `gap-12`; cards in grids use `gap-4`.

## Building blocks

- `components/app-header.tsx` — `<AppHeader active="..." />` renders the top bar and the mobile bottom
  tab bar. Pass `mobileTabs={false}` on immersive pages (the reader) that have their own bottom UI.
- `components/page.tsx` — `PageContainer`, `PageHeader` (eyebrow/title/description/actions),
  `SectionHeader`, `EmptyState`, `FilterPills`.
- `components/hsk-badge.tsx`, `components/story-cover.tsx`, `components/story-card.tsx`,
  `components/series-card.tsx`.
- `components/ui/*` — shadcn primitives (Button, Badge, Card, Sheet) on Base UI, themed by tokens.
- `components/theme-toggle.tsx` — light / dark / system.

Pages use `<main className="flex-1">` with no custom background.

## Buttons

- Primary: `inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90`
- Secondary: `... border border-border bg-surface hover:bg-muted`
- Ghost/icon: `size-9 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground`
- Or `<Button>` from `components/ui/button.tsx` (variants: default, outline, secondary, ghost, destructive, link).

## Accessibility

Real `<button>`/`<a>`, `aria-label` on icon-only controls, `aria-current`/`aria-pressed`/`aria-checked`
for state, visible focus, hit targets ≥ 36px, respect `prefers-reduced-motion` (handled globally).
