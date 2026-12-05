<div align="center">

<br/>

# 🎯 NutriGain

### _Track Your Macros. Dominate Your Goals._

**A full-stack fitness tracking hub for athletes who take their nutrition and lifting seriously — monitor calories, log gym sessions, and visualize consistency through a premium, data-driven interface.**

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![GSAP](https://img.shields.io/badge/GSAP-3-88CE02?style=for-the-badge&logo=greensock)](https://gsap.com/)
[![Recharts](https://img.shields.io/badge/Recharts-3-FF6384?style=for-the-badge&logo=chartdotjs)](https://recharts.org/)

<br/>

</div>

---

## 📖 What Is NutriGain?

Most fitness apps either track food _or_ training — NutriGain does both, and does them beautifully. Designed for athletes who obsess over the details, **NutriGain** is a precision-first fitness tracking platform built to eliminate guesswork from your diet and training.

Instead of scattered spreadsheets and basic calorie counters, NutriGain gives you a unified, data-rich dashboard where you can:

- **Hit your macros** — track calories, protein, carbs, and fats in real time with a curated meal database
- **Log your lifts** — record every set as real numbers (kg × reps) per exercise, with automatic PR detection and progression charts
- **Stay consistent** — a GitHub-style activity heatmap, fed by real training volume, makes your habits impossible to ignore
- **See progress** — visualize body weight trends over time with interactive charts
- **Stay accountable** — a day-level daily log ties nutrition and gym sessions together in one place

---

## ✨ Features

| Feature                          | Description                                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🎯 **Macro Tracking**            | Real-time calorie, protein, carb, and fat monitoring with visual progress meters                                                                              |
| 🍽️ **Meal Database**             | Searchable database of meals with macro breakdowns per serving                                                                                                |
| 🏋️ **Numeric Set Logging**       | Log every working set as kg × reps per exercise; sessions are stored per day and merge as you train                                                           |
| 🏆 **Auto PR Detection**         | Personal records update automatically when you log a heavier set — no manual entry                                                                            |
| 📈 **PR Progression Charts**     | Per-exercise top-set weight chart over the last 6 months                                                                                                      |
| 📆 **Weekly Workout Schedules**  | Define which muscle groups to train on which days of the week                                                                                                 |
| 🔥 **Activity Heatmap**          | GitHub-style heatmap of the calendar year, fed by real training sessions and showing daily volume (kg lifted)                                                 |
| 📊 **Weight Progression Charts** | Interactive Recharts graphs to track body weight trends over time                                                                                             |
| 📅 **Daily Log**                 | Unified per-day log linking meals (breakfast, lunch, dinner) with gym status                                                                                  |
| 🔒 **Secure Auth**               | Passwords hashed with `bcryptjs`, JWT sessions in `httpOnly` cookies, route guards via a Next.js proxy, login rate limiting, and server-side input validation |
| 📱 **Fully Responsive**          | Fluid layout with a polished mobile experience                                                                                                                |
| 🛡️ **Admin Panel**               | Manage the global meal and exercise database from a dedicated admin interface                                                                                 |

---

## 🛠️ Tech Stack

### Frontend

- **[Next.js 16](https://nextjs.org/)** — App Router, file-based routing, route guards via the proxy convention
- **[React 19](https://react.dev/)** — UI library with hooks and context
- **[Tailwind CSS 4](https://tailwindcss.com/)** — Utility-first styling over the shared Geist/Meridian tokens
- **[GSAP 3](https://gsap.com/)** — Entrance animation on the auth shell
- **[Lenis](https://lenis.studiofreight.com/)** — Buttery smooth scrolling across the entire app
- **[Recharts 3](https://recharts.org/)** — Composable data visualization for weight trends and PR progression
- **[react-activity-calendar](https://www.npmjs.com/package/react-activity-calendar)** — GitHub-style gym heatmap
- **[react-tooltip](https://www.npmjs.com/package/react-tooltip)** — Contextual tooltips for heatmap cells
- **[date-fns](https://date-fns.org/)** — Lightweight date utility library

### Backend & Database

- **[Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)** — Serverless REST API endpoints
- **[MongoDB](https://www.mongodb.com/) + [Mongoose 8](https://mongoosejs.com/)** — NoSQL database with schema validation
- **[bcryptjs](https://www.npmjs.com/package/bcryptjs)** — Password hashing
- **[jose](https://www.npmjs.com/package/jose)** — JWT session cookies (signed in API routes, verified at the edge in the proxy)

### Dev Tools

- **ESLint** — Code linting with Next.js config
- **PostCSS** — CSS processing pipeline
- **pnpm** — Fast, disk-efficient package management

---

## 🗂️ Project Structure

```
NutriGain/
├── app/
│   ├── api/
│   │   ├── auth/                     # login, register, logout, me, change-password
│   │   ├── admin/micro-coverage/     # Micro-nutrient coverage report (admin)
│   │   ├── daily-log/                # GET/POST/PATCH the day, PUT/DELETE meal entries
│   │   ├── exercise-media/[slug]/    # Proxies licensed illustrations (see ATTRIBUTION.md)
│   │   ├── exercises/                # Exercise library + per-user PR data
│   │   ├── meals/                    # Global meal database (admin CRUD)
│   │   ├── onboarding/               # 'apply' | 'skip' — profile, goals, first weigh-in
│   │   ├── stats/                    # Aggregate readings for the Progress page
│   │   ├── users/                    # User directory & detail (admin)
│   │   ├── weight/                   # Body-weight entries
│   │   ├── workout-schedule/         # Weekly split, single-day PUT
│   │   ├── workout-sessions/         # Day/range/PR-series/summary, merge-upsert
│   │   └── workout-templates/        # Split templates
│   ├── admin/                        # Console: meals, exercises, users
│   │   ├── admin.css                 # page-local rules for the console
│   │   └── user/[id]/                # Member record (+ member.css)
│   ├── dashboard/
│   │   ├── page.js / today.css       # Today: "left today", slots, session status
│   │   ├── meal/                     # Meal log: search, entries, micro columns
│   │   ├── gym/                      # Gym: sets as kg × reps, PRs, heatmap
│   │   ├── stats/                    # Progress: weight, macros, consistency
│   │   └── account/                  # Account: identity, split, goals, appearance, security
│   ├── login/ register/ onboarding/  # Auth + first-run flow
│   ├── globals.css                   # Shell tokens, chrome, loader, skeletons, layout
│   ├── meridian.css                  # Meridian primitives shared by every signed-in surface
│   ├── landing.css                   # Landing page surface (.lp2)
│   ├── auth.css                      # Auth + onboarding surface (.au)
│   ├── layout.js                     # Root layout: fonts, providers, globals.css, meridian.css
│   ├── page.js                       # Landing page — hero, features, pricing, FAQ, CTA
│   └── error.js / global-error.js / not-found.js
├── components/
│   ├── layout/                       # The two shells that frame a page
│   │   ├── AppShell.js               # Sidebar + mobile chrome, one nav model, aria-current
│   │   └── AuthShell.js              # Login / register / onboarding shell (imports auth.css)
│   ├── ui/                           # Primitives with no domain knowledge
│   │   └── Logo.js, NavIcon.js, Loader.js
│   ├── skeletons/                    # Page-shaped placeholders, one base + four variants
│   │   └── Skeleton.js, Admin/Dashboard/Gym/Meal/StatsSkeleton.js
│   ├── lenis/                        # Smooth-scroll provider
│   │   └── LenisProvider.js
│   ├── features/                     # Domain components, each with its own sheet
│   │   ├── food/                     # FoodSheet.js + food-sheet.css
│   │   └── split/                    # SplitManager.js + split-manager.css
│   └── landing/                      # LandingHeader, PaintPanel, Reveal, DotHeadline, icons
├── context/
│   ├── AuthContext.js                # Global auth state
│   └── ThemeContext.js               # Light/dark preference
├── lib/                              # domain logic + infrastructure (never UI)
│   ├── auth/                         # auth.js · jwt-secret.js · rate-limit.js · authForm.js
│   │                                 #   JWT sign/verify, withAuth guard, login limiting,
│   │                                 #   client-side form rules
│   ├── db/                           # mongodb.js · db-name.js
│   │                                 #   connection singleton, database name resolution
│   ├── nutrition/                    # tdee.js · goals.js · micros.js · daily-log.js
│   │                                 #   BMR/TDEE + macro split, goal seeding, micro
│   │                                 #   targets, day rollups
│   ├── training/                     # workout-session.js · muscle-groups.js · heatmap.js
│   │                                 #   · exercise-media.js — set validation, muscle
│   │                                 #   mapping, heatmap merge, illustration proxy
│   ├── constants.js                  # Shared vocabularies (meals, muscles, weekdays)
│   └── validation.js                 # Payload validation for both domains
├── models/                           # User, Meal, DailyLog, Exercise, UserExerciseData,
│                                     #   UserSchedule, WorkoutSession,
│                                     #   WorkoutTemplate, Micros
├── public/                           # Icons & web manifest
├── proxy.js                          # Route guard — Next 16 "proxy" (middleware replacement)
├── .env.local.example                # Environment variable template
├── ATTRIBUTION.md                    # Third-party illustration credits
└── package.json
```

---

## 🎨 Styling

Styles are split by **ownership**, not by page mood: one global layer, one shared
component layer, and one small sheet per route. Every sheet paints from tokens, so a
colour or spacing change happens once.

| Tier                  | Files                                                                                                                                  | Holds                                                                                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tokens & shell**    | `app/globals.css`                                                                                                                      | `--shell-*` tokens (light + dark), sidebar/mobile/marketing chrome, loader, skeletons, layout container                                                        |
| **Shared primitives** | `app/meridian.css`                                                                                                                     | `--t1…--t3`, `--faint`, surfaces, the `m-*` component set (cards, chips, fields, buttons, tables). Scoped to `.mrd .gym .st .adm .auth .onb .splitmgr .er .nf` |
| **Surface themes**    | `app/landing.css` (`.lp2`), `app/auth.css` (`.au`)                                                                                     | The two surfaces that legitimately own a palette. Both define their own tokens inside their scope class                                                        |
| **Route sheets**      | `today.css`, `stats/stats.css`, `gym/gym.css`, `meal/meal.css`, `account/account.css`, `admin/admin.css`, `admin/user/[id]/member.css` | One file per route, co-located with its `page.js`, imported by it. Layout and page-specific composition only                                                   |

`components/features/food/food-sheet.css` and
`components/features/split/split-manager.css` sit beside their
components for the same reason — a sheet lives with the thing it styles.

**Rules the split depends on:**

1. **Route sheets carry no new colours.** They read `var(--…)`; a hex belongs in a token
   block. A surface may own a palette, but only inside its scope class.
2. **Anything a second page needs moves up to `meridian.css`** in the same change, so the
   route sheets stay page-specific instead of growing near-duplicates.
3. **Route sheets are imported after the layout's CSS**, so their rules win specificity
   ties the way the design expects — the order comes from the module graph, not from a
   `<style>` tag's position in the document.
4. Inline `<style>` is used **only** by `error.js`, `not-found.js` and `global-error.js`;
   `global-error.js` replaces the root layout, so it cannot rely on a stylesheet.

---

## 🌐 Application Flow

```
1. Landing Page (/)
   └── Product marketing page with the dashboard in the hero
       ├── Hero: "Know what's left. Not what you spent." + live markup of the Today screen
       ├── Features: meal slots, remaining macros, sets as weight × reps
       ├── Also included: weight trend, streaks, split planner, training heatmap
       ├── How it works: set targets → log meals and sets → read the trend
       ├── Pricing: one plan, $0, with the self-host path
       ├── FAQ: free?, targets?, lifting only?, data?, phone?
       └── "Get started free" → /register · "Sign in" → /login

2. Auth (/login, /register)
   ├── Register: POST /api/auth/register → creates User, sets JWT cookie
   └── Login:    POST /api/auth/login    → validates credentials (rate limited), sets JWT cookie

3. Onboarding (/onboarding, new accounts only)
   ├── Profile + activity + goal → Mifflin-St Jeor TDEE suggestion, live-previewed
   ├── POST /api/onboarding 'apply' → saves profile, seeds today's weight entry, sets macro goals
   └── POST /api/onboarding 'skip'  → marks onboardedAt, uses defaults

4. Dashboard (/dashboard)
   ├── "Left today" — remaining calories and macros, not totals already spent
   ├── Breakfast / lunch / dinner slots: per-entry macros, slot totals, one log action each
   ├── Today's split and session status, with the gym one click away
   └── Weight, streaks, and history live on Progress rather than being duplicated here

5. Meal Dashboard (/dashboard/meal)
   ├── Search the meal database → add entries at breakfast, lunch, or dinner
   ├── Real-time macro countdown meters (calories, protein, carbs, fats)
   └── Daily log backed by GET/POST /api/daily-log

6. Gym Dashboard (/dashboard/gym)
   ├── Today's scheduled muscle groups → inline kg × reps editor per exercise
   ├── Log Sets → PUT /api/workout-sessions (merge-upsert per day)
   ├── Heavier set logged → PR auto-updates with a 🏆 badge
   ├── PR progression chart per exercise (top-set weight, last 6 months)
   ├── Activity heatmap with real training volume in the tooltips
   ├── Body weight chart via Recharts (GET /api/weight)
   └── Mark workout as completed → updates gymStatus in DailyLog

7. Progress Page (/dashboard/stats)
   ├── Lead plate — weight, daily intake vs. goal, streak + 30-day activity strip
   ├── Weight trend against target with an inline weigh-in ledger (GET /api/weight)
   ├── Macro meters vs. goals and per-week averages (GET /api/stats)
   ├── Training frequency and weekly volume rows
   ├── Consistency: streak, logged days, and a year heatmap with year chips
   └── 7/30/90-day window selector — every reading is scoped to it

8. Admin Panel (/admin)
   ├── Manage the global meal database (add, edit, delete meals)
   ├── Manage the exercise library (add, edit, delete exercises)
   ├── Edit the weekly workout schedule and manage the meal/exercise databases
   └── View registered users and their stats

9. Sign Out
   └── POST /api/auth/logout → clears JWT cookie → redirect to /
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18 or higher
- **pnpm** (`npm install -g pnpm` or see [pnpm.io/installation](https://pnpm.io/installation))
- A **MongoDB** instance (local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

### 1. Clone the repository

```bash
git clone https://github.com/your-username/nutrigain.git
cd nutrigain
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root (see `.env.local.example` for reference):

```env
# MongoDB connection string
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/nutrigain?retryWrites=true&w=majority

# JWT secret — required, at least 32 characters
# Generate one with: openssl rand -base64 32
JWT_SECRET=your-super-secret-jwt-key-here

# Node environment
NODE_ENV=development
```

> ⚠️ **Never commit `.env.local` to version control.** It is already listed in `.gitignore`.

### 4. Apply database migrations

Schema changes ship with an idempotent migration script. Preview what it would
do, then apply it:

```bash
pnpm run db:migrate:dry   # report only
pnpm run db:migrate       # apply
```

### 5. Run the development server

```bash
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Build for production

```bash
pnpm run build
pnpm run start
```

---

## 🤝 Contributing

Contributions are welcome! Please open an issue first to discuss what you would like to change.

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/my-new-feature`
3. Commit your changes: `git commit -m 'feat: add some feature'`
4. Push to the branch: `git push origin feature/my-new-feature`
5. Open a Pull Request

---

<div align="center">

Made with ❤️ and lots of ☕

_© 2026 NutriGain. Built for athletes._

</div>
