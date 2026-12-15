# Personal Money Tracker

A mobile-first web app for tracking income and expenses, setting monthly budgets,
and planning savings. It installs on an iPhone Home Screen like a native app and
syncs between phone and computer.

## Features

- [x] Email/password accounts, data synced across devices
- [x] Starter income and expense categories for every new user
- [x] Quick entry of income and expenses, with edit and delete
- [x] Monthly totals (in, out, left) and month switcher
- [x] Monthly budgets per category with progress bars
- [x] Savings goals and a monthly saving plan
- [x] Bottom tab bar and automatic dark mode
- [ ] Spending insights and suggestions
- [ ] Automatic tracking: Apple Pay (iOS Shortcuts), bank statement import, bank alert emails

## Tech stack

| Part      | Choice                         | Why |
|-----------|--------------------------------|-----|
| Frontend  | React 19 + Vite                | Fast dev server, simple component model |
| Backend   | Supabase (Postgres + Auth)     | Hosted database, login, and sync with no server code |
| Security  | Postgres Row Level Security    | Each user can only read their own rows |
| Mobile    | Progressive Web App            | Installs on iPhone without the App Store |
| Hosting   | GitHub Pages + GitHub Actions  | Free, deploys on every push to `main` |

## Project structure

```
src/
  main.jsx            App entry point, registers the service worker
  App.jsx             Chooses which screen to show (setup, login, home)
  index.css           Mobile-first styles
  lib/
    supabase.js       Shared Supabase client
    useSession.js     Hook that tracks who is logged in
    api.js            Every database query in one place
    dates.js          Date helpers (month ranges, labels)
    money.js          Currency formatting
    plan.js           Saving plan math (monthly amount per goal)
  components/
    Login.jsx         Sign in / create account
    Home.jsx          App shell: header, month picker, tab bar, shared data
    ProgressBar.jsx   Reusable progress bar
    QuickAdd.jsx      Add or edit a transaction
    MonthSummary.jsx  Money in, out and left this month
    TransactionList.jsx  Transactions grouped by day
  screens/
    EntriesScreen.jsx Add and review income and expenses
    BudgetsScreen.jsx Monthly limit per category
    SavingsScreen.jsx Savings goals and saving plan
public/
  manifest.webmanifest, sw.js, icons   PWA files for "Add to Home Screen"
supabase/
  schema.sql          Tables, security policies, default categories
.github/workflows/
  deploy.yml          Build and publish to GitHub Pages
```

## Data model

- **categories**: name, kind (`income` or `expense`), icon
- **transactions**: amount, kind, date, note, category, source (`manual`, `apple_pay`, ...)
- **budgets**: monthly limit per expense category
- **savings_goals**: target amount, amount saved, target date

## Run it locally

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase SQL Editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env` and fill in your project URL and anon key
   (Project Settings > API).
4. `npm install` then `npm run dev`.

## Deploy

1. In the GitHub repo, go to Settings > Pages and set Source to **GitHub Actions**.
2. Add the secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   (Settings > Secrets and variables > Actions).
3. Push to `main`. The app is published at `https://<username>.github.io/personal-money-tracker/`.
4. In Supabase > Authentication > URL Configuration, set the Site URL to that address.

## Install on iPhone

Open the site in Safari, tap Share, then **Add to Home Screen**.
