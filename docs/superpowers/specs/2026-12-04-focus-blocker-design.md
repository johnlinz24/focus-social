# Focus Social: section blocker + focus sessions (Android)

Date: 2026-12-04 · Status: draft for approval · Approach: A (Expo app + local native Android module)

## Intent and why

A personal Android app (one user: the owner, installed straight to their own phone, never published) that stops
mindless scrolling in social apps without deleting them. Instead of blocking whole apps, it blocks the
time-wasting **sections** inside them (Instagram Reels, TikTok For You, …) while leaving the useful parts usable.

Two ways it controls things:

1. **Normal rules**: always-on, per-section blocks the owner switches on or off.
2. **Focus sessions** (Pomodoro): during a Work phase everything is blocked; during a Break nothing is.

The core idea that makes it work for this owner: **friction with their own words**. Every block carries a note
saying *why* they blocked it, and that note is shown back to them at the moment they're about to give in.

## Goals

- Block chosen sections of Instagram, TikTok, Facebook, X and LinkedIn, reliably, even when Focus Social is closed.
- Pomodoro-style focus sessions that override normal rules.
- Notes on blocks, shown when trying to unblock and on the block screen.
- A simple history of unblocks / bypasses, so the owner can see their own patterns.

## Non-goals

- iOS, web, Play Store publishing, multiple users, accounts or cloud sync (Supabase stays unused; everything is on
  the phone).
- Blocking any app other than the five listed (no general app blocker).
- Statistics beyond the history list (no charts, screen-time totals, streaks) in this version.
- Long breaks after N rounds, schedules ("block Reels 22:00–07:00"), widgets.

## Anti-goals (would make it a failure even if it "works")

- **Easy to switch off on impulse.** Every way out must cost a short, deliberate wait.
- **Blocking only while Focus Social is open.** It must keep blocking after the app is swiped away or the phone
  restarts.
- **Noticeable lag or battery drain** in the social apps.
- **Breaking messaging the owner relies on** when they haven't asked for messages to be blocked.

## Constraints

- Android only. Uses an `AccessibilityService` to see which screen of a target app is open, which is the only way
  to act on sections inside another app.
- Installed as an Expo **development/preview build** (`expo run:android` or an EAS APK), never Expo Go.
- **Sideloaded apps on Android 13+ are under "Restricted settings"**: the Accessibility toggle is greyed out until the
  owner opens *App info → ⋮ → Allow restricted settings*. Onboarding must walk through this.
- Section detection depends on each app's internal screen structure (view IDs, content descriptions, selected tab
  labels). **App updates will break some detections.** Fixing one must be a small data edit, not a code change.
- The project's architecture rules apply (`CLAUDE.md`): feature folders under `src/features/`, thin `app/` routes,
  ESLint-enforced boundaries, `npm run typecheck && npm run lint && npm test` green.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | This Expo project + a **local Expo native module** in Kotlin for the always-on parts | Reuses the project; blocking survives the app being closed. Costs some Kotlin and a dev build. |
| B | Fully native Kotlin app | Simplest Android fit, but throws away the project and its setup. |
| C | Expo + community accessibility/overlay libraries | Less Kotlin, but thin, poorly maintained libraries that send every screen event to JavaScript: slow, battery-hungry, and dead when Android kills the JS runtime. |

Picked A because it keeps the owner's project and still puts detection and blocking in native code that runs
without JavaScript.

## Target apps and blockable sections

Proposed list (the builder's call, which the owner can correct). Every app also gets a **"Whole app"** switch.

| App | Package | Sections |
|---|---|---|
| Instagram | `com.instagram.android` | Reels, Home feed, Stories, Explore, Messages |
| TikTok | `com.zhiliaoapp.musically` (also `com.ss.android.ugc.trill` in some regions) | For You, Following, Friends, Inbox (messages) |
| Facebook | `com.facebook.katana` | Feed, Reels & Video, Stories, Marketplace |
| Facebook Messenger | `com.facebook.orca` | Whole app (this is "Facebook messages") |
| X | `com.twitter.android` | For You, Following, Explore, Messages |
| LinkedIn | `com.linkedin.android` | Feed, Video, Messaging |

"Messages" sections are: Instagram Messages, TikTok Inbox, Messenger, X Messages and LinkedIn Messaging.

## How it behaves (decided with the owner)

### Normal mode (no focus session running)

- Rules screen: per app, a switch per section (+ Whole app).
- **Turning a block on** opens a sheet: "Why are you blocking this?" The note is optional, but the sheet is
  always shown. The note is kept per section, pre-filled next time, and editable.
- **Turning a block off** shows the note ("You blocked Reels on Dec 4" + the note), with **Keep it blocked** and
  **Turn off anyway**. The second button unlocks after a **10 s** countdown.
- **Opening a blocked section** shows the block screen on top of the app: section name, the note,
  **Go back** (sends a Back action and closes the block screen), and **Let me in for 5 min**, which unlocks after
  10 s and allows that one section for 5 minutes.
- **The block screen covers the content but leaves the app's bottom tab bar tappable** (owner decision). Apps open
  on their feed / For You; with that section blocked the owner can still tap to Messages, profile, etc. The block
  screen is therefore a `TYPE_ACCESSIBILITY_OVERLAY` window sized to the content area, using the bounds of the
  app's tab bar node from the accessibility tree; if no tab bar is found, it covers the full screen.
  Whole-app blocks always cover the full screen.

### Focus session (Pomodoro)

- **Focus sets** (owner decision, added after the prototype): a session is always started from a named set. Each set
  has a name, **work minutes** (5–180, step 5), **break minutes** (5–60, step 5), **laps** (1–8, or **"until I
  stop"**) and its own **"Block messages during work"** switch. One lap = one work phase + the break after it.
  Starter sets: **Study** 50/10, 3 laps, messages blocked; **Exercise** 30/15, 2 laps, messages open; **Project
  work** 60/5, until I stop, messages blocked.
- The Focus (home) screen lists the sets with a **Start** button each. Sets are created, edited and deleted in
  Settings ("Add a set", Edit, Delete) and are **locked while a session runs**; a running session uses a frozen copy.
- The session ends by itself **after the last lap's work phase** (no trailing break); on the last lap the screen says
  "Done at HH:MM. This is the last lap." With "until I stop" the laps repeat until ended. The screen shows
  "{Set}: work, lap N of M" (or "lap N" when unlimited).
- **Work phase** (owner decision): normal rules are ignored and the **whole app** is blocked by package name for all
  five apps plus Messenger: full-screen block, which doesn't depend on section detection. Exception: if the set's
  **"Block messages during work"** is off, Messenger stays open and in the other apps every screen
  except the messages sections is covered with the tab bar left usable, so the owner can reach messages. The block
  screen offers **Go back** only: no "let me in". Notes aren't involved.
- **Break phase:** nothing is blocked (normal rules are suspended too).
- **End early:** a confirmation whose button unlocks after **10 s**. After a session ends, normal rules are back.
- **Pause:** stops the clock; while paused, Work-phase blocking stays on. (Builder's call; keeps pausing from
  being a loophole.)
- A **pinned notification** shows the phase and time left for the whole session (this is also the
  foreground-service notification). At each phase change there's a vibration and a notification.
- The timer keeps running if the app is closed, and **survives a reboot** (the session resumes from saved
  start time if still within it).

### Ways around it (owner decision: guard the cheap ones)

- **During Work, rules and focus sets are locked** (read-only in the UI; native ignores `setPolicy` changes
  that loosen blocking until the session ends or is ended early).
- **Clock tampering doesn't work:** the session clock is based on `SystemClock.elapsedRealtime()`, not wall time.
  After a reboot (which resets elapsed time), the session resumes from the last saved elapsed progress, so a reboot
  never shortens Work.
- **Blocker turned off:** if the Accessibility service is disabled, a high-priority notification says so (from the
  foreground service while a session runs), and the home screen shows a warning banner.
- **Not guarded (accepted):** opening Android's own Settings / App info to disable, force-stop or uninstall.

### History

A list, newest first: block turned off (with the note shown at the time), "let me in" used, session ended early,
session completed. Each entry has the app, the section and the time; session entries name the set and lap
("Finished Study, 3 laps", "Ended Exercise early, lap 1").

## Architecture (decided: approach A)

```text
React Native (src/)                          Native Kotlin (modules/focus-blocker/)
┌───────────────────────────────┐            ┌───────────────────────────────────────┐
│ features/rules     (switches, │ setPolicy  │ BlockerAccessibilityService           │
│   notes, unblock countdown)   │──────────▶│   window/content events for 6 pkgs    │
│ features/focus     (start/end,│ start/end  │   match detection rules → block?      │
│   timer display, settings)    │──────────▶│ BlockScreen (overlay/activity, native) │
│ features/history              │◀──────────│ FocusTimerService (foreground, notif.) │
│ features/onboarding (perms)   │  events +  │ Store (SharedPreferences): policy,     │
│ core/db: rules, notes, events │  drain     │   session, temp allowances, event log │
└───────────────────────────────┘            └───────────────────────────────────────┘
```

- **Source of truth for settings is SQLite in JS** (`core/db`, new tables for rules/notes, settings, history
  events). On every change, JS compiles an **active policy** (which sections are blocked, their notes, and the
  detection rules) and sends it to native with `setPolicy(json)`. Native saves it and works from that copy, so it
  needs no JavaScript to run.
- **Detection rules are data**, kept in `src/` (for example `src/features/rules/detection/*.ts`, one file per
  app) and shipped inside the policy. Fixing a broken detection = edit one data file, then rebuild and reinstall the
  APK (one command); during development, a JS reload is enough. No native code changes.
  Each rule matches on package + any of: a view resource-id, a content description, the selected bottom-tab label.
- **Native owns the clock.** A session is stored as `{startedAt, workMin, breakMin, pausedAt?, pausedTotalMs}`;
  the current phase is computed from that. The same pure calculation exists in TS for the UI and is tested.
- **Native owns things that happen while JS isn't running** ("let me in", Go back, ended early from the
  notification) and appends them to a native event log. JS **drains** that log into SQLite history when the app
  opens or receives a native event.
- The module is a local Expo module (`modules/focus-blocker`, Expo Modules API) with a config plugin that adds the
  accessibility service (with its XML config limited to the six packages), the foreground service
  (Android 14 `foregroundServiceType`), boot receiver and required permissions to the manifest.
- New app-level features follow the project's rules: `src/features/{rules,focus,history,onboarding}`, each with an
  `index.ts`; the starter `home` demo screen is replaced by the focus/home screen.

## Device and build setup

- **Owner's phone: Samsung, Android 14 (One UI 6).** Onboarding text and deep links target it; other phones are not
  a goal.
- This PC has no Android tooling yet. **Install Android Studio** (SDK, JDK, `adb`; no account needed) and build
  locally with `npx expo run:android` (development) and a release APK for daily use. Not EAS (would need an account).
- Initial detection rules come from the owner's phone over USB (`adb` + `uiautomator dump` / Layout Inspector) with
  all five apps installed and logged in. *(Assumed; if USB isn't possible, the plan adds a hidden in-app "capture
  current screen" debug tool instead.)*

## Onboarding / permissions (in this order, worded for Samsung One UI 6)

1. Notifications (Android 13+).
2. Allow restricted settings: *Settings → Apps → Focus Social → ⋮ → Allow restricted settings* (explained with
   steps, opens App info). Then turn on the Accessibility service: *Settings → Accessibility → Installed apps →
   Focus Social* (opens Accessibility settings). Show live status: on/off.
3. Battery: set Focus Social to *Unrestricted* (*Apps → Focus Social → Battery*) and add it to *Never sleeping
   apps* (*Battery → Background usage limits*), so One UI doesn't kill the timer or the service.

The home screen shows a warning banner whenever the Accessibility service is off, since nothing blocks without it.

## Decided parts (owner)

- Android only, personal use, sideloaded.
- Normal per-section rules + Pomodoro focus sessions that override them.
- Work = everything blocked; messages blocking during work is a setting. Break = nothing blocked.
- Notes on blocks: asked for on block, shown on unblock (with countdown) and on the block screen.
- End early = 10 s wait. Approach A.
- Block screen leaves the tab bar usable; Work = whole-app block (except messages when that setting is off).
- Guard only the cheap ways around it (locked settings in Work, tamper-proof clock, "blocker off" alert).
- Phone: Samsung, Android 14.
- Apps: Instagram, TikTok, Facebook, X, LinkedIn.

## Builder's calls (marked as such; owner may override)

- Exact section list per app (table above), the Whole-app switch, and Messenger as Facebook's messages.
- Note optional; countdown lengths 10 s; "let me in" = 5 min for one section.
- Pause keeps blocking on; long breaks not included.
- Supabase/auth/sync code stays in the repo but is unused and hidden from the UI.
- App name **Focus Social**, Android package `com.focussocial.app`, scheme `focussocial`.
- Fixing detections needs a rebuild of the installed APK (no update service, no account).
- Android Studio for local builds; USB access to the phone for capturing detection rules (assumed).

## Left to the builder

- The block screen's exact look, within the project's theme.
- Event filtering and debouncing for performance, and the initial detection rules (found by inspecting each app
  with the Accessibility Inspector / `uiautomator dump` on the owner's phone and app versions).
- SQLite table design and migration, the shape of the policy JSON, native↔JS event API names.
- Screen layouts for Rules, Focus/Home, History, Settings, Onboarding (use `impeccable` + `ui-ux-pro-max`).
- Test strategy beyond: TS unit tests for policy compiling, phase math and note/unblock flows; a manual test checklist
  per app/section on the device.
