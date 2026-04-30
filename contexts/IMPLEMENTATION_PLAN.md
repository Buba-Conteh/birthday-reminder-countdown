# Implementation Plan

Covers three features in build order. Phases 1 and 2 are pure JS/TS and testable in Expo Go.
Phase 3 requires an EAS build. Run the shared SQL migration before starting any phase.

> **Backward compatibility rule:** Every change must degrade gracefully.
> - SQL columns use `DEFAULT` so existing rows are never null.
> - New TS fields are optional (`?`) until a default makes them always-present.
> - New component props have default values so call sites compile without changes.
> - `Linking.openURL` calls are wrapped in `canOpenURL` checks with a fallback alert.

---

## Shared SQL Migration (run once before Phase 1)

Run in the Supabase dashboard or via CLI before touching any code.

```sql
-- Phase 1: wish tracking
ALTER TABLE birthdays
  ADD COLUMN IF NOT EXISTS wished_at timestamptz DEFAULT NULL;

-- Phase 2: year-unknown support
ALTER TABLE birthdays
  ADD COLUMN IF NOT EXISTS year_unknown boolean NOT NULL DEFAULT false;
```

Both columns have defaults so every existing row stays valid without a data backfill.

---

## Phase 1 — Wish Composer

Fix the dead "Send Wish" and "Mark Wished" buttons on `TodayBanner`.
Testable in Expo Go. No new screens — uses a `Modal`.

### Files to create

#### `components/birthday/WishComposer.tsx`
- `Modal` (presented over the list screen, not a new route)
- Props: `visible`, `name`, `aiMessage?: string`, `onClose`, `onWished`
- Editable `TextInput` pre-filled with `aiMessage` (premium) or a generic template (free)
- Three send buttons using `Linking.openURL`:
  - WhatsApp → `whatsapp://send?text=<encoded>`
  - SMS → `sms:?body=<encoded>`
  - Email → `mailto:?body=<encoded>&subject=Happy Birthday!`
- Each button guarded with `Linking.canOpenURL()` — shows `Alert` if app not installed
- "Done / Mark as Wished" button calls `onWished` which triggers `markWished(id)` in context

### Files to modify

#### `types/birthday.ts`
```ts
// Add to Birthday interface:
wishedAt?: string;    // ISO timestamp — null until first wish this year
yearUnknown: boolean; // added here so the type is complete before Phase 2 UI lands
```
`yearUnknown` defaults to `false` in all existing reads — backward safe.

#### `contexts/birthdays-context.tsx`
- Map `year_unknown → yearUnknown` and `wished_at → wishedAt` in the Supabase select/realtime mapper
- Expose new mutation:
  ```ts
  markWished: (id: string) => Promise<void>
  // UPDATE birthdays SET wished_at = NOW() WHERE id = $1 AND user_id = $2
  // Patches local state in-place after success
  ```
- On initial fetch and realtime events, existing rows with `wished_at = null` map cleanly to `wishedAt: undefined`

#### `components/home/TodayBanner.tsx`
```ts
// Add to TodayBirthdayItem:
wishedToday: boolean;  // derived in parent: wishedAt date === today's date
yearUnknown: boolean;  // hides "Turning X" line (Phase 2 display fix, safe to add now)

// Add to TodayBannerProps:
onSendWish: (id: string) => void;   // default: () => {}
onMarkWished: (id: string) => void; // default: () => {}
```
- "Send Wish" `Pressable` gets `onPress={() => onSendWish(b.id)}`
- "Mark Wished" `Pressable` gets `onPress={() => onMarkWished(b.id)}`
- When `wishedToday === true`: replace button text with "✓ Wished!" and disable re-press

#### `app/(tabs)/(list)/index.tsx`
- Derive `wishedToday` per birthday:
  ```ts
  wishedToday: b.wishedAt
    ? new Date(b.wishedAt).toDateString() === today.toDateString()
    : false
  ```
- Hold local state `wishComposerId: string | null`
- Pass `onSendWish={(id) => setWishComposerId(id)}` to `TodayBanner`
- Pass `onMarkWished={markWished}` to `TodayBanner`
- Render `<WishComposer>` modal controlled by `wishComposerId`

### Backward compatibility notes
- `onSendWish` and `onMarkWished` have default no-op values → existing `TodayBanner` usages compile unchanged
- `wishedAt` is optional in the type → existing birthday objects without the field remain valid
- `yearUnknown` defaults to `false` → "Turning X" still shows for all existing birthdays until Phase 2

---

## Phase 2 — Year-Unknown Birthday Support

Testable in Expo Go. Depends on the `year_unknown` column from the shared migration
and the `yearUnknown` field already added to `Birthday` in Phase 1.

### Files to modify

#### `components/birthday/BirthdayForm.tsx`
- Add `yearUnknown: boolean` to `BirthdayFormValues` with default `false`
- Add a `Switch` row below the date picker:
  ```
  [ Year unknown ]  ────────────● (toggle)
  ```
- When toggled ON: override the year in `birthDate` to `2000`
  (stable placeholder; leap year ensures Feb 29 is valid)
- Pass `yearUnknown` through `onSave()`

#### `contexts/birthdays-context.tsx`
- Include `year_unknown: values.yearUnknown` in both `addBirthday` and `updateBirthday` Supabase payloads
- Already maps `year_unknown` from DB since Phase 1 — no additional fetch changes needed

#### `utils/contacts.ts`
- Auto-detect year absence during `pickContact()`:
  ```ts
  const yearUnknown = !result.birthday?.year || result.birthday.year === 0;
  const year = yearUnknown ? 2000 : result.birthday.year;
  ```
- Return `{ birthday: new Date(year, month, day), yearUnknown }` so `BirthdayForm` pre-fills the toggle

#### `app/birthday-details.tsx`
- Pass `yearUnknown` from the `birthday` object into display logic
- When `yearUnknown === true`: hide the "Turning" info card entirely (the card renders `null`)
- Age calculation still runs (needed for other logic) but the result is never displayed

#### `components/home/TodayBanner.tsx`
- `yearUnknown` prop already added in Phase 1
- When `yearUnknown === true`: hide the `"Turning {b.turningAge}"` text node

#### `components/home/UrgentCard.tsx`
- Add `yearUnknown: boolean` prop (default `false`)
- When `true`: hide `<Text style={styles.age}>Turning {turningAge}</Text>`

#### `components/home/TimelineCard.tsx`
- Add `yearUnknown: boolean` prop (default `false`)
- When `true`:
  - Hide `"Turning {turningAge}"` text
  - Skip milestone detection (`MILESTONE_AGES.includes(turningAge)` → always false)

#### `app/(tabs)/(list)/index.tsx`
- Pass `yearUnknown={b.yearUnknown}` to `UrgentCard` and `TimelineCard`
- Pass `yearUnknown` inside the `todaysBirthdays` items mapped to `TodayBanner`

### Backward compatibility notes
- All new props default to `false` → components render identically for existing data
- Existing birthdays in Supabase have `year_unknown = false` (column default) → no visual regression
- `BirthdayForm` only sends `year_unknown: true` on explicit user toggle — existing edit flows are unchanged

---

## Phase 3 — Home Screen Widget

**Requires EAS build — not testable in Expo Go.**
Complete Phases 1 and 2 and cut an EAS build before starting this phase.

### Architecture

The widget process is isolated from the JS runtime. Communication is one-way:
```
birthdays-context (JS) → syncWidgetData() → shared storage → native widget reads
```

`syncWidgetData` is called after every mutation (add, update, delete) and on initial load.
The widget never writes back — it is read-only.

### Widget data shape

```ts
// utils/widget-data.ts
interface WidgetBirthday {
  name: string;
  daysUntil: number;
  relationship: string;   // drives badge colour
  turningAge: number | null; // null when yearUnknown
}
// Payload: JSON array, max 2 items, sorted by daysUntil ascending
```

### Files to create

#### `utils/widget-data.ts`
- `syncWidgetData(birthdays: Birthday[]): Promise<void>`
  - Picks next 2 upcoming birthdays (daysUntil >= 0, sorted ascending)
  - Serialises to JSON
  - Writes to platform shared storage (see below)
- iOS path: `UserDefaults` with App Group suite name
- Android path: `react-native-android-widget`'s `SharedStorage`

#### `widgets/BirthdayWidget.tsx` (Android only)
- React Native component tree rendered by `react-native-android-widget`
- Reads the JSON payload from `SharedStorage`
- Renders: name, days countdown (`"3 days"` / `"Tomorrow"` / `"Today!"`), relationship colour dot

#### `ios/BirthdayWidget/` (iOS only — Swift files)
- `BirthdayWidgetBundle.swift` — entry point
- `BirthdayWidget.swift` — SwiftUI `Widget` + `TimelineProvider`
- `BirthdayWidgetView.swift` — SwiftUI view (~60 lines)
- Reads `UserDefaults(suiteName: "group.app.rork.birthday-reminder-countdown")`
- Refreshes on a 30-minute `TimelineEntry` interval

### Files to modify

#### `app.json`
```json
// iOS — add App Groups entitlement
"ios": {
  "entitlements": {
    "com.apple.security.application-groups": [
      "group.app.rork.birthday-reminder-countdown"
    ]
  }
}

// Plugins — add widget packages
"plugins": [
  ["react-native-widget-extension", { ... }],  // iOS config plugin
  ["react-native-android-widget", {
    "widgets": [{ "name": "BirthdayWidget", "label": "Next Birthday" }]
  }]
]
```

#### `contexts/birthdays-context.tsx`
- Import `syncWidgetData` from `utils/widget-data`
- Call after: initial fetch, `addBirthday`, `updateBirthday`, `deleteBirthday`, realtime event
- Wrap in `try/catch` — widget sync failure must never crash the main app

### Backward compatibility notes
- `syncWidgetData` is fire-and-forget with silent catch → zero impact if widget packages are absent in dev
- `RECEIVE_BOOT_COMPLETED` Android permission is already declared in `app.json`
- iOS widget extension is an independent target — removing it doesn't affect the main app binary

---

## Progress Tracker

| Phase | Status |
|---|---|
| Shared SQL migration | ✅ Done (run SQL in Supabase dashboard) |
| Phase 1 — Wish Composer | ✅ Done |
| Phase 2 — Year-Unknown Support | ⬜ Not started |
| Phase 3 — Home Screen Widget | ✅ Done (requires packages + EAS build) |
