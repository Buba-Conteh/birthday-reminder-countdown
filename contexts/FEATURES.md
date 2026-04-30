# Planned Feature Improvements

This file tracks planned and in-progress feature additions for the Birthday Reminder & Countdown app.

---

## Already Built (do not re-implement)

### AI Gift & Message Suggestions ✅
Available in `app/birthday-details.tsx` for **premium users only**.
- Powered by `@rork-ai/toolkit-sdk`'s `generateText` via `components/ai-suggestions.tsx`
- Generates a personalised birthday message + 3–4 gift ideas based on name, age, relationship, and notes
- "Gift Ideas" buttons on `UrgentCard` and `TimelineCard` navigate directly to this screen
- Free users see a premium upsell card in the same location

---

## High Priority

### 1. Wish Templates & Message Composer
The "Send Wish" button on `TodayBanner` is currently a no-op. Implement:
- Use the AI-generated message from `AISuggestions` as a pre-filled template
- One-tap deep links to WhatsApp (`whatsapp://send?text=...`), SMS (`sms:?body=...`), and email (`mailto:?body=...`)
- Optional custom message editor before sending
- **Files to touch:** `components/home/TodayBanner.tsx`, new `components/birthday/WishComposer.tsx`

### 2. Save & Track Gift Ideas
The AI already suggests gifts — add the ability to save them:
- Bookmark specific AI-suggested gifts per birthday
- Bought / not-bought status toggle per saved gift
- Gift history by year so users don't repeat gifts
- **Files to touch:** `types/birthday.ts` (add `savedGifts` field), `contexts/birthdays-context.tsx`, `components/ai-suggestions.tsx`, `app/birthday-details.tsx`

### 3. Bulk Contact Import
The contacts tab currently imports one contact at a time. Implement:
- Multi-select contact picker showing only contacts with a birthday set in their device profile
- Batch insert to Supabase in a single call
- Conflict detection (name already exists)
- **Files to touch:** `utils/contacts.ts`, `app/(tabs)/contacts.tsx`

## Medium Priority

### 4. Year-Unknown Birthday Support
Users often know a birth date but not the year. Implement:
- "Year unknown" toggle on `BirthdayForm`
- Store as a special sentinel year (e.g. `0001`) or a separate boolean column `year_unknown`
- Hide age display when year is unknown; show only the date
- **Files to touch:** `components/birthday/BirthdayForm.tsx`, `types/birthday.ts`, `contexts/birthdays-context.tsx`, `supabase-migration.sql`

### 5. Notification Time Customization
Currently reminder times are fixed options (1 month, 1 week, etc.). Implement:
- Per-birthday custom notification time (hour + minute picker for "morning of")
- Store as extended `reminders` structure: `{ type: ReminderTime, time?: string }`
- **Files to touch:** `types/birthday.ts`, `utils/notifications.ts`, `components/birthday/BirthdayForm.tsx`

### 6. Birthday Groups / Tags
Natural premium feature for power users:
- Create named groups (e.g. "Work Team", "Family")
- Assign a birthday to one or more groups
- Filter list and calendar views by group
- **Files to touch:** new `contexts/groups-context.tsx`, `types/birthday.ts`, `app/(tabs)/(list)/index.tsx`, `supabase-migration.sql`

## Lower Priority / Future

### 7. Home Screen Widget
Show the next 1–2 upcoming birthdays without opening the app.
- iOS: `expo-widgets`
- Android: `react-native-android-widget`

### 8. CSV / iCal Import & Export
- Export: extend `utils/data-export.ts` to support `.ics` (iCalendar) and `.csv`
- Import: parse uploaded file, map fields, batch insert

### 9. Annual Recap Screen
- "Year in Review" — birthdays remembered, streaks, most wished relationship type
- Drives the in-app review prompt flow (`lib/review-prompt.ts`)
- Good candidate for a premium-only screen

### 10. Recurring Notes per Year
Log what gift was given or message sent for each calendar year, visible in `app/birthday-details.tsx`.
