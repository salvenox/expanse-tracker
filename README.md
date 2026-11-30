# expanse-tracker

Pocket Ink — AI driven expense tracker for students with an editorial cream-and-ink design theme.

## Stack

- React 19 + TypeScript + Vite 8
- Tailwind CSS v4 (PostCSS)
- shadcn/ui structure (`src/components/ui`)
- lucide-react, motion (framer-motion)
- localStorage persistence

## Features

- Onboarding flow: name, student level, source of money, monthly budget, custom categories
- Main dashboard: expense logging with quantity counter, unit price × quantity, date picker
- Recent transactions ledger with delete and inline validation
- Monthly calendar grid with date breakdown panel and category-wise progress bars
- Extra money / inflow tracking with live balance and wise daily spend indicator
- Settings modal: edit profile, manage categories, start new month, switch/reset user
- CSV export of expenses and inflows
- Responsive layout with motion/react entrance animations

## Theme

- Page background: Warm Cream `#F6F4F0`
- Primary text / ink: Deep Charcoal `#171412`
- Primary accent: Vibrant Vermilion `#FF4829`
- Fonts: Inter (display), Figtree (body), IBM Plex Mono (numbers/currency/dates)

## Scripts

- `npm run dev` — start dev server
- `npm run build` — TypeScript check + production build
- `npm run lint` — run oxlint
