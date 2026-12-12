# Fintrack

A private shared-finance app for two people. Fintrack gives each person their own
transactions while both members see one combined ledger. Ownership is enforced in
PostgreSQL, not just in the interface.

Built with React Native, Expo, Expo Router, TypeScript, Supabase Auth, PostgreSQL,
Row Level Security, and EAS Build for Android.

> **Build status:** the source, database migrations, tests, and EAS configuration are
> complete. A production APK has **not** been produced in this environment because no
> Supabase project or EAS account was available. See [docs/apk-build.md](docs/apk-build.md)
> and the final delivery notes.

## What is implemented

### Authentication

- Email/password registration with invitation-only enforcement.
- Login, logout, and "sign out on all devices".
- Password reset by email with PKCE deep-link handling.
- Persistent sessions through device storage (AsyncStorage + Supabase token refresh).
- First account bootstrap; every later account must match a live invitation.

### Shared space

- Create a shared space with default income and expense categories.
- Rename the space (owner only).
- View both members and their roles.
- Owner-only invitation creation and revocation.
- Single-use invitation links with 24-hour, 3-day, or 7-day expiry.
- Invitation links can be copied or shared through the Android share sheet.
- Optional email delivery through a Supabase Edge Function and Resend.
- Remove the second member (owner only); their existing transactions remain and become
  read-only.

### Transactions

- Shared ledger with owner attribution.
- Search across description, notes, category, and owner.
- Filter by owner, type, category, and date preset.
- Add, edit, and delete only your own transactions.
- Confirmation before deletion.
- Custom category creation while adding a transaction.
- Optimistic-feeling React Query invalidation and realtime refresh.

### Overview and reports

- Combined income, expense, and balance.
- Per-person income, expense, and balance cards.
- Recent transactions and running balance chart.
- Reports with week, month, and year periods.
- Combined and per-person views.
- Income/expense trend bars and category donut breakdown.

### Settings

- Profile display name.
- Shared Space management.
- Light, dark, and system themes, persisted on the device.
- Account details, security, help, and about screens.
- Support contact, privacy information, and sign-out controls.

Every visible control performs an action. There are no placeholder buttons.

## Tech stack

| Layer | Choice |
| --- | --- |
| Mobile | React Native 0.88, Expo SDK 58, Expo Router 58 |
| Language | TypeScript 6, strict mode |
| Data fetching | TanStack React Query 5 |
| Validation | Zod 4 |
| Icons and charts | Lucide React Native, custom `react-native-svg` charts |
| Backend | Supabase Auth, PostgreSQL, Row Level Security |
| Optional server work | Supabase Edge Functions (invitation email only) |
| Build | EAS Build, Android APK |

No Next.js backend, Google Sheets, AI features, or client-side `service_role` key.

## Repository layout

```text
.
├── app/                         Expo Router routes
│   ├── (auth)/                  Welcome, login, register, password reset
│   ├── (app)/                   Guarded application shell
│   │   ├── (tabs)/              Home, transactions, reports, settings
│   │   ├── settings/            Account, profile, appearance, security, help, about
│   │   ├── space/               Shared space and invitations
│   │   └── transaction/         Detail and edit screens
│   ├── invite/[token].tsx       Deep-linked invitation acceptance
│   ├── transaction/new.tsx      Add-transaction modal
│   ├── join.tsx                 Create or join a shared space
│   └── setup.tsx                Configuration screen
├── components/                  Reusable UI, charts, transaction, and brand components
├── contexts/AuthProvider.tsx    Session, profile, membership, and guarded status
├── hooks/                       React Query data hooks and realtime subscription
├── lib/                         Dates, money, finance math, validation, links, Supabase
├── services/                    Data access separated from presentation
├── supabase/
│   ├── migrations/              Schema, functions/triggers, RLS/grants/realtime
│   ├── functions/send-invitation Optional Resend email function
│   └── tests/rls-check.mjs      Local PostgreSQL/RLS verification
├── theme/                       Colors, spacing, typography, theme provider
├── types/                       App and database models
├── docs/                        Setup, testing, installation, and APK guides
├── .env.example
├── app.json
├── eas.json
└── package.json
```

## Quick start

### 1. Requirements

- Node.js 20 or newer
- npm
- A Supabase project
- Expo Go or an Android emulator/device for development

### 2. Install dependencies

```bash
npm install
```

### 3. Create the Supabase schema

Open the Supabase SQL editor and run the migrations in filename order:

1. `supabase/migrations/20261212000100_schema.sql`
2. `supabase/migrations/20261212000200_functions.sql`
3. `supabase/migrations/20261212000300_rls.sql`

Or, with the Supabase CLI linked to your project:

```bash
supabase init                      # creates supabase/config.toml
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

The full setup, including Auth URL configuration and the optional email function, is in
[docs/supabase-setup.md](docs/supabase-setup.md).

### 4. Configure environment variables

```bash
cp .env.example .env
```

Fill in:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

Only the anon/publishable key belongs in a mobile app. Never put a `service_role`
key in `.env`, `app.json`, or `eas.json`.

### 5. Run the app

```bash
npx expo start
```

Press `a` for an Android emulator, or scan the QR code with Expo Go. You can also run
the web build with `npx expo start --web`; the Android target is the primary target.

### 6. First use

1. Register the first account. This account bootstraps the invitation-only system.
2. Create the shared space. Default categories are seeded automatically.
3. Open **Settings → Shared Space** and invite your partner by email.
4. Send the one-time link. It expires and can be used once.
5. Your partner registers or signs in with that exact email, opens the link, and accepts.

Until the first account is registered, the Supabase project is technically open to the
first sign-up. Register the owner account immediately after setup.

## Security model

### Row Level Security

RLS is enabled on every table: `profiles`, `shared_spaces`, `shared_members`,
`invitations`, `categories`, and `transactions`.

| Table | Read | Write |
| --- | --- | --- |
| `profiles` | Yourself and your space partner | Only your own row |
| `shared_spaces` | Members only | Rename by owner only |
| `shared_members` | Members only | Owner may remove the second member; inserts only through RPCs |
| `invitations` | Owner only (hashes only) | RPCs only |
| `categories` | Members only | Members; space and type are immutable |
| `transactions` | Members only | Owner only; ownership and space frozen by trigger |

Helper functions (`is_space_member`, `is_space_owner`, `shares_space_with`) are
`SECURITY DEFINER` with a fixed `search_path`, which prevents recursive policy issues.
Direct inserts into membership and invitation tables are not granted to clients.

### Invitation security

- 256-bit random tokens generated by PostgreSQL.
- Only the SHA-256 hash is stored in `invitations.token_hash`.
- Tokens are single-use, expiring, and revocable.
- Acceptance requires the signed-in email to equal `invited_email`.
- Creating a new invitation revokes the previous pending link for that space.
- A database trigger on `auth.users` rejects sign-ups without a live invitation after
  the bootstrap account.
- Acceptance runs inside a `SECURITY DEFINER` function with a row lock.

### Transaction ownership

- `transactions.user_id` defaults to `auth.uid()`.
- RLS `WITH CHECK` prevents inserting a transaction in another person's name.
- A trigger rejects updates that change `user_id`, `space_id`, or `created_at`.
- The category must belong to the same space and match the transaction type.
- Editing and deleting require `user_id = auth.uid()`.
- `updated_at` is maintained by the database.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public anon/publishable key |
| `EXPO_PUBLIC_INVITE_EMAIL_ENABLED` | No | `true` only when the email function is deployed |
| `EXPO_PUBLIC_SUPPORT_EMAIL` | No | Support address shown in Help and About |

Supabase Edge Function secrets (never bundled in the app):

- `RESEND_API_KEY`
- `INVITE_FROM`

## Testing

```bash
npm run typecheck   # strict TypeScript
npm test            # 50 unit tests for finance, dates, formatting, validation, invites
npm run test:sql    # 21 PostgreSQL/RLS checks against the real migrations (PGlite)
npx expo export --platform web  # verifies the production bundle
```

See [docs/testing.md](docs/testing.md) for what is covered and what requires a live
Supabase project.

## Android APK

Read [docs/apk-build.md](docs/apk-build.md). In short:

```bash
npx eas login
npx eas init
npx eas env:create --name EXPO_PUBLIC_SUPABASE_URL ...
npx eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY ...
npm run build:apk
```

EAS requires your account and build credentials. The APK status is reported honestly in
the final delivery notes.

## Known limitations

- A network connection is required; the app is not an offline-first ledger.
- Each account belongs to exactly one shared space with a maximum of two members.
- Email changes and in-app account deletion are not exposed in this release.
- Invitation email delivery is disabled until the optional Edge Function is deployed.
- The project has not been exercised against a live Supabase project in this environment,
  because no project credentials were provided.
- No APK was built here because EAS authentication and an Expo project ID were unavailable.
- No push notifications, bank syncing, budgets, or AI features are included.

## Data safety

- No real financial data is included in the repository.
- No secrets are committed. `.env` is gitignored; only `.env.example` is tracked.
- The mobile app contains only the public anon key.
- The optional email function runs with the caller's JWT and validates the invitation
  through RLS before contacting Resend.

## License

Private project for Bim and Via. No license is granted for redistribution.
