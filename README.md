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
- [x] Redesigned login with password reset
- [x] Floating add button with a bottom-sheet form
- [x] Tap-to-pay capture: an iPhone Shortcut logs every Apple Pay purchase and
      sends a push notification to categorize it, with a "Recent tap purchases" inbox
- [ ] Spending insights and suggestions
- [ ] Automatic tracking: bank statement import, bank alert emails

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
    push.js           Turn push notifications on/off for this device
    useSession.js     Hook that tracks who is logged in
    api.js            Every database query in one place
    dates.js          Date helpers (month ranges, labels)
    money.js          Currency formatting
    plan.js           Saving plan math (monthly amount per goal)
  components/
    Login.jsx         Sign in / create account / forgot password
    NewPassword.jsx   Set a new password after a reset link
    Home.jsx          App shell: header, month picker, tab bar, add sheet, shared data
    Icon.jsx          SVG line icons
    Sheet.jsx         Bottom sheet (slide-up panel)
    TapInbox.jsx      Recent Apple Pay purchases waiting for a category
    TapSetup.jsx      Shortcut setup guide and capture key
    ProgressBar.jsx   Reusable progress bar
    QuickAdd.jsx      Add or edit a transaction
    MonthSummary.jsx  Money in, out and left this month
    TransactionList.jsx  Transactions grouped by day
  screens/
    EntriesScreen.jsx Add and review income and expenses
    BudgetsScreen.jsx Monthly limit per category
    SavingsScreen.jsx Savings goals and saving plan
    SettingsScreen.jsx Account, sign out, tap-to-pay setup
public/
  manifest.webmanifest, sw.js, icons   PWA files; sw.js also shows push notifications
supabase/
  schema.sql          Tables, security policies, default categories
  migrations/         Changes to run on an existing database
  functions/tap/      Edge Function the iPhone Shortcut calls; sends push notifications
.github/workflows/
  deploy.yml          Build and publish to GitHub Pages
```

## Data model

- **categories**: name, kind (`income` or `expense`), icon
- **transactions**: amount, kind, date, note, category, source (`manual`, `apple_pay`, ...)
- **budgets**: monthly limit per expense category
- **savings_goals**: target amount, amount saved, target date
- **capture_keys**: one secret key per user for the iPhone Shortcut
- **pending_payments**: Apple Pay purchases logged by the Shortcut, waiting to be added
- **push_subscriptions**: devices that get a notification when you pay

## Tap-to-pay capture

A web app can't see Apple Pay payments directly, so an iOS Shortcuts
automation does the listening:

1. Wallet's **Transaction** trigger runs the Shortcut when you tap your card.
2. The Shortcut posts the amount, merchant and card to the `tap` Edge Function
   (`supabase/functions/tap`), using your capture key.
3. The function saves it with `log_tap_payment` and sends a Web Push
   notification, "Add $6.45 at Starbucks?", to every device you turned
   notifications on for.
4. Tapping the notification opens the add form, filled in. Pick a category, tap Add.

Purchases you don't add right away wait under **Recent tap purchases**.
The Shortcut steps are in the app under **Settings**.

### Deploy the tap function (once)

1. Make VAPID keys: `deno run supabase/functions/tap/generate-vapid-keys.ts`.
2. Supabase > Edge Functions > Secrets: add `VAPID_KEYS` (the printed JSON)
   and `VAPID_CONTACT` (e.g. `mailto:you@example.com`).
3. Deploy the function, either with the CLI
   (`supabase functions deploy tap`, which reads `supabase/config.toml`) or in
   the dashboard (Edge Functions > Deploy a new function > Via Editor, name it
   `tap`, paste `index.ts`). Turn **Verify JWT** off for it: the function checks
   the capture key itself.
4. On iPhone (iOS 16.4+), open the app from the Home Screen, go to Settings
   and tap **Turn on** under Notifications.

## Run it locally

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase SQL Editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env` and fill in your project URL and anon key
   (Project Settings > API).
4. `npm install` then `npm run dev`.

Already have a database from an earlier version? Run the files in
`supabase/migrations/` that you haven't run yet, in order.

## Deploy

1. In the GitHub repo, go to Settings > Pages and set Source to **GitHub Actions**.
2. Add the secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   (Settings > Secrets and variables > Actions).
3. Push to `main`. The app is published at `https://<username>.github.io/personal-money-tracker/`.
4. In Supabase > Authentication > URL Configuration, set the Site URL to that address.

## Install on iPhone

Open the site in Safari, tap Share, then **Add to Home Screen**.
