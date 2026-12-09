# PotLuck

PotLuck is a group budgeting app for Android (iOS compatible) built with React Native and Expo. Friends, roommates and travel groups can share expenses, split them fairly, keep personal budgets, and settle up with e-transfers.

**Course:** CPRG-303-A, Mobile Development, SAIT
**Team:** Team Maximum (Group 2)

## Features

- **Accounts:** sign up, log in and log out with email and password, and edit your profile (name, e-transfer email, light or dark appearance).
- **Groups:** create a group, share its invite code, and join a group with a code.
- **Expenses:** add an expense with an amount, description, payer, date and category, and split it equally, by custom amounts or by percent. Shares are exact to the cent. See a group's expense history with filters, open an expense for details, and edit or delete the ones you added or paid. A bar chart shows spending by category.
- **Budgets:** set a personal budget per group (weekly or monthly), and get a warning banner at 80% and 100% of it. Only your own share of each expense counts.
- **Balances and settling up:** see who owes whom in a group and record payments made by e-transfer.

## Screens

Login and create account, Home, Groups list, Group details, Create group, Join group, Invite, Add expense (with payer, category and split pickers), Expense added, Expense history, Expense detail, Budget, Balances, Settle up and Profile.

## Tech stack

| Area       | Technology                                                   |
| ---------- | ------------------------------------------------------------ |
| App        | React Native 0.88, Expo SDK 58, TypeScript                   |
| Navigation | Expo Router (file-based routing, typed routes)               |
| Backend    | Supabase (PostgreSQL, authentication, row level security)    |
| Styling    | React Native StyleSheet with a shared theme (light and dark) |
| Tests      | Jest with jest-expo                                          |

See [ARCHITECTURE.md](ARCHITECTURE.md) for the decisions behind these choices.

## Getting started

### Requirements

- [Node.js](https://nodejs.org) (LTS)
- Android Studio with an emulator, or the [Expo Go](https://expo.dev/go) app on a phone
- A Supabase project

### 1. Install

```bash
git clone https://github.com/NikoDewit/mobile-development-group-2-project.git
cd mobile-development-group-2-project
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run the contents of [`supabase/schema.sql`](supabase/schema.sql). It creates the tables, security rules and functions.
3. In Authentication settings, make sure email and password sign-in is enabled.

### 3. Add your keys

Create a file named `.env` in the project root:

```
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Both values are in the Supabase dashboard under Project Settings, then API. The `.env` file is not committed.

### 4. Run the app

```bash
npx expo start
```

Press `a` to open the Android emulator, or scan the QR code with Expo Go. After adding or renaming screens, restart with `npx expo start -c` to refresh the route types.

## Useful commands

| Command            | What it does                                        |
| ------------------ | --------------------------------------------------- |
| `npm start`        | Start the Expo dev server                           |
| `npm run android`  | Start and open on the Android emulator              |
| `npm test`         | Run the unit tests (the expense split calculations) |
| `npx tsc --noEmit` | Type check the whole project                        |
| `npm run lint`     | Run the linter                                      |

## Project structure

```
src/
  app/              Screens and navigation (Expo Router)
    (auth)/         Login and create account
    (tabs)/         Home, Groups, Budget, Balances and Profile tabs
    expense/        Add expense flow, expense detail and Expense added
    expenses.tsx    Expense history for a group
  components/       Shared UI components (buttons, cards, chips, avatars, banners)
  constants/        Theme: colours, text styles, spacing
  lib/expenses/     Expense logic: splits, draft, history helpers, budget maths
  providers/        Login session shared across the app
  services/         All database calls (auth, groups, expenses, profile)
  types/            Database types
  utils/            The Supabase client
supabase/           Database schema
```

## How the expense part works

- **Money is whole cents.** Amounts are stored and calculated as integers (96.40 is 9640), so shares always add up exactly. Any leftover cent goes to the payer.
- **One row per person.** Each expense is a row in `expenses` plus one row per member in `expense_splits`.
- **One data layer.** Screens only call `services/expenses.ts`, which reads and writes Supabase.
- **Permissions.** Group members can see and add expenses. Only the person who added or paid an expense can edit or delete it. Supabase row level security enforces this, and the app hides the buttons to match.
- **Unit tests.** The split calculations in `src/lib/expenses/split.ts` are covered by tests in `src/lib/expenses/__tests__`.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): technology choices and architecture decision records
- [SCOPE_CHANGES.md](SCOPE_CHANGES.md): what changed from the Phase 2 plan and why

## Team

| Name    | Main areas                                                             |
| ------- | ---------------------------------------------------------------------- |
| Douglas | Navigation, theme and shared components, budgets                       |
| Caelan  | Accounts, groups and profile                                           |
| Daniel  | Home, balances and settlements                                         |
| Niko    | Expenses: add, split, history, detail, edit and delete, spending chart |

## Attributions

**Frameworks and libraries**

- [Expo](https://expo.dev) and [React Native](https://reactnative.dev) (MIT)
- [Expo Router](https://docs.expo.dev/router/introduction/) (MIT) for navigation
- [Supabase](https://supabase.com) for the database and authentication
- [TypeScript](https://www.typescriptlang.org) (Apache-2.0)
- [Jest](https://jestjs.io) and jest-expo (MIT) for unit tests

**Design assets**

- [Inter](https://rsms.me/inter/) typeface by Rasmus Andersson (SIL Open Font License 1.1)
- [Ionicons](https://ionic.io/ionicons) via @expo/vector-icons (MIT)
- UI mock-ups designed in Figma by Team Maximum

**Charts**

- The spending chart is built with plain React Native views, no chart library.

**AI assistance**
Claude (Anthropic) was used to help plan work and review code. Each team member can explain every piece of code they submitted, as agreed in our Phase 1 team contract.

## License

See [LICENSE](LICENSE).
