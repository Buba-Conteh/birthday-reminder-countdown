# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Context Documents

- [Project Overview](contexts/PROJECT_OVERVIEW.md) — tech stack, user flows, Supabase schema, component hierarchy, monetisation model, and known constraints.
- [Planned Features](contexts/FEATURES.md) — prioritised backlog of features to build, with specific files to touch for each one.

## Commands

```bash
# Install dependencies
bun install

# Start dev server
bun start

# Start with cache cleared
bun start --clear

# Build for Android (EAS)
bun run build:android

# Build for iOS (EAS)
bun run build:ios

# Submit to stores
bun run submit:android
bun run submit:ios
```

No local test runner is configured — testing is done via the Expo dev client on device/emulator.

## Environment Setup

Copy `supabase.env.example` to `.env` and fill in:
- `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (required)
- RevenueCat keys (optional, app degrades gracefully without them)
- OAuth redirect URLs (see `OAUTH_SETUP.md`)

## Architecture

### Backend
Supabase is the sole backend. All auth, data, and real-time functionality goes through `lib/supabase.ts`. The `backend/` directory (Hono + tRPC) is **deprecated and unused** — do not add new functionality there.

### Navigation (Expo Router)
- `app/_layout.tsx` — root layout; handles the auth gate (redirects unauthenticated users to `/auth`), initializes RevenueCat, schedules review prompts, and wires up push notification deep linking.
- `app/(tabs)/_layout.tsx` — bottom tab navigator with 4 tabs: List, Calendar, Contacts, Profile.
- `app/auth/_layout.tsx` — stack navigator for the auth flow (login → OTP → forgot/reset password).
- All modal-style screens (`add-birthday`, `birthday-details`, `edit-birthday`, `edit-profile`, `paywall`) are presented as stack modals from the root layout.

### State management
All state lives in React Contexts — **do not introduce Zustand or React Query at the feature level**, even though both packages are installed. The three contexts are:
- `contexts/auth-context.tsx` — user session, all auth mutations, OAuth, OTP, password reset, soft-delete account.
- `contexts/birthdays-context.tsx` — birthday CRUD, real-time Supabase channel subscription, notification scheduling on create/update.
- `contexts/subscription-context.tsx` — RevenueCat offerings & purchase mutations, syncs `is_premium` to the Supabase `profiles` table.

### Data model
Supabase tables:
- `profiles` — extended user data (`name`, `policy_accepted`, `is_premium`, `deleted_at`). Always joined with the Supabase auth user.
- `birthdays` — per-user records; soft-deleted via `deleted_at`. `reminders` column stores an array of `ReminderTime` strings.

Migration SQL files in the repo root (`supabase-migration*.sql`) must be run manually in the Supabase dashboard or via CLI.

### Notifications
`utils/notifications.ts` schedules Expo notifications for each `ReminderTime` on a birthday. `birthdays-context.tsx` calls these utilities on every create/update — reminder scheduling is not deferred or batched.

### Premium gating
Check `useSubscription().isPremium` (or `useAuth().user.isPremium`). RevenueCat is optional; if the API key is absent, the app falls back to treating all users as free-tier. The paywall is at `app/paywall.tsx`.

### Component structure

**`components/ui/`** — primitive building blocks (`Button`, `FormField`, `ScreenContainer`). `Button` supports `loading` prop which shows an `ActivityIndicator` and blocks re-press.

**`components/birthday/`** — domain components:
- `BirthdayForm` — the single shared form used by both `add-birthday` and `edit-birthday` screens. Pass `initialValues` for edit mode, `showContactImport` to show the contacts picker button.
- `Avatar` — circular photo with `Cake` icon fallback. Accepts `size` and `fallbackColor`.
- `RelationshipBadge` — colored pill badge driven by `getRelationshipColor`.

**`components/home/`** — list screen sub-components (`TodayBanner`, `UrgentCard`, `TimelineCard`, `StatsRow`, `UpgradeBanner`). Each is a standalone component; the list screen composes them.

**`utils/relationship.ts`** — exports `getRelationshipColor(rel)`, the `RELATIONSHIPS` array, and `REMINDER_OPTIONS`. Use these constants everywhere — do not redefine them inline in screens.

### Path alias
`@/*` maps to the repo root. Use `@/components/...`, `@/lib/...`, `@/contexts/...`, etc. everywhere.

### Styling
No Tailwind/NativeWind. Use `StyleSheet.create` with values from `constants/colors.ts`. Primary brand color is `#8A2BE2`.
