# Project Overview

## What It Is
Birthday Reminder & Countdown is a cross-platform mobile app (iOS + Android) that helps users track, remember, and act on the birthdays of people they care about. It goes beyond a simple reminder by surfacing countdowns, milestone ages, gift ideas, and relationship context.

## Target Users
People who want to never miss a birthday — particularly those with large social circles or family networks. Premium users get unlimited birthdays; free users are capped at 10.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo 54 + Expo Router 6 (file-based navigation) |
| Language | TypeScript (strict mode) |
| UI | React Native, `StyleSheet.create`, no CSS framework |
| Backend | Supabase (PostgreSQL + Auth + Realtime) |
| Auth | Supabase Auth — email/password, OTP, OAuth (Google, Facebook) |
| Subscriptions | RevenueCat (in-app purchases, graceful no-op if unconfigured) |
| State | React Context only (`@nkzw/create-context-hook`) |
| Async data | TanStack React Query (used in `subscription-context.tsx` for RevenueCat) |
| Build | Bun + EAS (Expo Application Services) |
| Notifications | Expo Notifications (local, scheduled per birthday) |

## Key User Flows

### Onboarding
1. User opens app → unauthenticated → redirected to `app/auth/index.tsx`
2. Signs up with email → OTP verification (`app/auth/verify-otp.tsx`) → lands on home tab
3. Accepts privacy policy during signup (stored as `policy_accepted` on `profiles` table)

### Core Loop
1. **Add birthday** — `app/add-birthday.tsx` (modal) → `BirthdayForm` component → saved to Supabase → notifications scheduled
2. **Home screen** — sorted list, today's birthdays with confetti, 7-day urgent strip, 30-day timeline, mini calendar
3. **Birthday details** — `app/birthday-details.tsx` — shows info grid, notes, and the AI Suggestions section; "Gift Ideas" buttons on home cards link here
4. **AI Suggestions** — `components/ai-suggestions.tsx` — premium-only; uses `@rork-ai/toolkit-sdk`'s `generateText` to produce a personalised message and 3–4 gift ideas based on name, age, relationship, and notes
5. **Edit birthday** — `app/edit-birthday.tsx` (modal) → same `BirthdayForm` component, pre-filled

### Notifications
- Scheduled locally via Expo Notifications on every create/update
- Reminder times: 1 month, 1 week, 3 days, 1 day, morning of (configurable per birthday)
- Permissions requested on app launch (`app/_layout.tsx`)

### Premium / Paywall
- Free: up to 10 birthdays
- Premium: unlimited birthdays + future premium features
- Gate checked in `add-birthday.tsx` before insert
- `UpgradeBanner` shown on home screen when free limit is reached
- Paywall at `app/paywall.tsx`, powered by RevenueCat offerings

### Cross-Device Sync
- Supabase Realtime channel subscription in `contexts/birthdays-context.tsx`
- Any change on another device triggers a full refetch

## Supabase Schema (simplified)

```sql
profiles        (id, name, policy_accepted, is_premium, deleted_at, created_at, updated_at)
birthdays       (id, user_id, name, birth_date, relationship, custom_relationship,
                 photo_uri, notes, reminders jsonb, deleted_at, created_at, updated_at)
app_reviews     (id, user_id, rating, feedback_text, created_at)
```

Soft-delete pattern: `deleted_at` timestamp instead of hard deletes on both `profiles` and `birthdays`.

## Component Hierarchy (simplified)

```
app/_layout.tsx              ← auth gate, providers, review prompt
├── app/auth/                ← login, OTP, forgot/reset password
└── app/(tabs)/              ← main app (requires auth)
    ├── (list)/index.tsx     ← home screen (TodayBanner, UrgentCard, TimelineCard…)
    ├── calendar.tsx
    ├── contacts.tsx
    └── profile.tsx

Modals (stack):
  add-birthday.tsx → BirthdayForm
  edit-birthday.tsx → BirthdayForm
  birthday-details.tsx
  edit-profile.tsx
  paywall.tsx
```

## Monetisation Model
- Free tier: 10 birthday limit (hard gate in `add-birthday.tsx`)
- Premium: one-time or subscription via RevenueCat (offerings configured in RevenueCat dashboard)
- `is_premium` flag synced from RevenueCat to `profiles.is_premium` after each purchase/restore

## Known Constraints
- The `backend/` directory (Hono + tRPC) is **deprecated** — all data goes through Supabase directly
- No automated test suite — QA is done via Expo dev client on device
- Notifications are local only — no server-side push (limits reliability when app is uninstalled/reinstalled)
