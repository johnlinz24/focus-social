# Focus Social Blocker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> (Those two skills aren't installed on this machine: run the tasks in order yourself, or install them first.)

**Goal:** A personal Android app that blocks chosen sections of Instagram, TikTok, Facebook (+ Messenger), X and
LinkedIn, with notes-as-friction and Pomodoro focus sessions that block whole apps during Work.

**Architecture:** React Native (Expo Router) screens own settings, notes and history in SQLite and compile a
JSON **policy** that they push to a local Expo native module (`modules/focus-blocker`, Kotlin). The native side
(AccessibilityService, overlay, foreground timer service, boot receiver) runs without JavaScript, decides from the
policy + session clock, and records what happens in an event log that JS drains into history.

**Tech Stack:** Expo SDK 57, React Native 0.86, TypeScript strict, Expo Router, NativeWind, Zustand, expo-sqlite,
Jest (jest-expo) + Testing Library 14; Kotlin via the Expo Modules API, JUnit 4 for native unit tests; Android
Studio (SDK, JDK, adb) on Windows.

**Spec:** `docs/superpowers/specs/2026-12-04-focus-blocker-design.md`

## Global Constraints

- Android only; owner's phone is **Samsung, Android 14 (One UI 6)**. Never Expo Go; dev build or release APK.
- App name **Focus Social**, package `com.focussocial.app`, scheme `focussocial`.
- Packages: Instagram `com.instagram.android`; TikTok `com.zhiliaoapp.musically` and `com.ss.android.ugc.trill`;
  Facebook `com.facebook.katana`; Messenger `com.facebook.orca`; X `com.twitter.android`; LinkedIn `com.linkedin.android`.
- Countdown waits: **10 s** (turn block off, "let me in", end early). "Let me in" allows **one section for 5 min**.
- Sessions start from a **focus set**: name, work 5–180 min (step 5), break 5–60 min (step 5), laps 1–8 or
  `0` = "until I stop", per-set "Block messages during work". Starter sets: Study 50/10 ×3 msgs blocked; Exercise
  30/15 ×2 msgs open; Project work 60/5 until I stop, msgs blocked. Session ends after the last lap's work phase.
  Sets are edited in Settings and read-only during a session.
- Work = whole-app block for all six packages (full screen, Go back only). If messages allowed during work:
  Messenger open, other apps covered except their messages sections, tab bar left usable. Break = nothing blocked.
- Pause keeps Work blocking on. During a session, rules and focus sets are read-only.
- Session clock uses `SystemClock.elapsedRealtime()`; a reboot never shortens Work.
- Block screen is a `TYPE_ACCESSIBILITY_OVERLAY` window covering the content and leaving the app's tab bar
  tappable (full screen when no tab bar is found, and always for whole-app blocks).
- Everything stays on the phone: no Supabase, no accounts, no EAS.
- Project rules in `CLAUDE.md` apply: feature folders + `index.ts`, ESLint boundaries,
  `npm run typecheck && npm run lint && npm test` green at the end of every task.

## Review Focus

- **Leaving a blocked section while covered** (tapping the Messages tab under a cover): the cover disappears within
  one accessibility event. Test: Task 6 `decide` returns `Hide` when no blocked section matches.
- **"Let me in" expiring while the user stays on the screen:** the cover comes back at 5:00 without a new screen
  change. Test: Task 6 `decide` at `allowance.until + 1`; Task 7 schedules a recheck at expiry.
- **Phone reboot in the middle of Work:** Work resumes and is not shorter than before the reboot (at most the last
  checkpoint interval is repeated). Test: Task 6 `SessionClock` reboot cases.
- **Opening the app twice or draining twice** must not duplicate history entries. Test: Task 9 drain idempotency.
- **Settings → "Reset local database"** must also wipe the new tables and leave a working schema. Test: Task 3
  `resetDatabase` test.

---

### Task 1: App identity and Android build setup

**Files:**
- Modify: `app.json` (name, slug, scheme, `android.package`, drop iOS/web-only bits not needed), `package.json` (`name`)
- Create: `docs/android-setup.md` (steps below, for the owner)

**Interfaces:**
- Produces: a dev build of `com.focussocial.app` running on the owner's phone via `npx expo run:android`.

- [ ] **Step 1:** Owner installs Android Studio (default components: SDK, platform-tools, JDK). Set
  `ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk` and add `%ANDROID_HOME%\platform-tools` to PATH. Write these steps in
  `docs/android-setup.md`, including enabling *Developer options → USB debugging* on the Samsung.
- [ ] **Step 2:** Run `adb devices`. Expected: the phone listed as `device`.
- [ ] **Step 3:** Set `app.json`: `"name": "Focus Social"`, `"slug": "focus-social"`, `"scheme": "focussocial"`,
  `"android.package": "com.focussocial.app"`; `package.json` `"name": "focus-social"`. Add `/android` stays in
  `.gitignore` (prebuild output is generated, not committed).
- [ ] **Step 4:** Run `npx expo run:android --device`. Expected: the app opens on the phone showing the current tabs.
- [ ] **Step 5:** `npm run typecheck && npm run lint && npm test` pass. Commit `chore: rename app to Focus Social and document Android setup`.

### Task 2: App/section catalog and detection-rule data

**Files:**
- Create: `src/features/rules/catalog.ts`, `src/features/rules/detection/types.ts`,
  `src/features/rules/detection/{instagram,tiktok,facebook,messenger,x,linkedin}.ts`,
  `src/features/rules/detection/index.ts`, `src/features/rules/index.ts`
- Test: `__tests__/features-rules-catalog.test.ts`

**Interfaces:**
- Produces:
  - `type AppId = 'instagram' | 'tiktok' | 'facebook' | 'messenger' | 'x' | 'linkedin'`
  - `type SectionId = \`${AppId}.${string}\`` ; whole-app section id is `` `${appId}.app` ``
  - `interface SectionDef { id: SectionId; appId: AppId; label: string; isMessages: boolean; wholeApp: boolean }`
  - `interface AppDef { id: AppId; label: string; packages: string[]; sections: SectionDef[] }` (sections include the whole-app one, first)
  - `const APPS: AppDef[]`, `function getSection(id: SectionId): SectionDef | undefined`
  - `interface SectionMatcher { viewIds?: string[]; contentDescriptions?: string[]; selectedTabLabels?: string[] }`
  - `interface AppDetection { appId: AppId; tabBarViewIds: string[]; sections: Partial<Record<SectionId, SectionMatcher>> }`
  - `const DETECTION: AppDetection[]`

Sections (from the spec): Instagram `reels, feed, stories, explore, messages*`; TikTok `foryou, following, friends,
inbox*`; Facebook `feed, reels, stories, marketplace`; Messenger `app` only (isMessages); X `foryou, following,
explore, messages*`; LinkedIn `feed, video, messaging*` (* = isMessages).

- [ ] **Step 1: Write the failing tests**
  - `every app has a whole-app section first`: `APPS.every(a => a.sections[0].wholeApp && a.sections[0].id === \`${a.id}.app\`)`
  - `messages sections are exactly`: ids where `isMessages` equal `['instagram.messages','tiktok.inbox','messenger.app','x.messages','linkedin.messaging']`
  - `tiktok has both packages`: `['com.zhiliaoapp.musically','com.ss.android.ugc.trill']`
  - `every non-whole-app section has a detection matcher with at least one non-empty list` (Messenger exempt)
  - `section ids are unique`
- [ ] **Step 2:** `npx jest __tests__/features-rules-catalog.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement the catalog. Detection files start with **placeholder matchers** (best-known resource ids,
  e.g. Instagram `com.instagram.android:id/clips_viewer_view_pager` for reels), each marked `// TODO(capture)`;
  Task 11 replaces them with values captured on the phone.
- [ ] **Step 4:** Test passes. Commit `feat(rules): app and section catalog with detection data`.

### Task 3: SQLite schema v2 and repositories

**Files:**
- Modify: `src/core/db/schema.ts` (`SCHEMA_VERSION = 2`, add tables to `SCHEMA`, `MIGRATIONS[2]`),
  `src/core/db/migrations.ts` (`resetDatabase` drops the new tables too)
- Create: `src/features/rules/rulesRepo.ts`, `src/features/history/historyRepo.ts`, `src/features/history/index.ts`
- Test: `__tests__/migrations.test.ts` (extend), `__tests__/features-rules-repo.test.ts`, `__tests__/features-history-repo.test.ts`

Tables:
```sql
CREATE TABLE IF NOT EXISTS block_rules (
  section_id TEXT PRIMARY KEY,
  blocked INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  blocked_since TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS history_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('rule_disabled','bypass','session_ended_early','session_completed')),
  section_id TEXT,
  note TEXT,
  occurred_at INTEGER NOT NULL,          -- epoch ms
  native_event_id TEXT UNIQUE            -- null for JS-originated events
);
CREATE INDEX IF NOT EXISTS idx_history_occurred ON history_events(occurred_at DESC);
```

**Interfaces:**
- Produces:
  - `interface BlockRule { sectionId: SectionId; blocked: boolean; note: string | null; blockedSince: string | null }`
  - `rulesRepo.getAll(db): Promise<BlockRule[]>`
  - `rulesRepo.setBlocked(db, sectionId, blocked: boolean, note?: string | null): Promise<void>` — turning on sets
    `blocked_since` to now and saves `note` when given; turning off keeps the note.
  - `type HistoryType = 'rule_disabled' | 'bypass' | 'session_ended_early' | 'session_completed'`
  - `interface HistoryEvent { id: number; type: HistoryType; sectionId: SectionId | null; note: string | null; occurredAt: number; nativeEventId: string | null }`
  - `historyRepo.add(db, e: Omit<HistoryEvent,'id'>): Promise<void>` — uses `INSERT OR IGNORE` (dedupe on `native_event_id`)
  - `historyRepo.list(db, limit = 200): Promise<HistoryEvent[]>` newest first

- [ ] **Step 1: Failing tests**
  - migrations: from version 1, `MIGRATIONS[2]` statements run and `user_version = 2`; `resetDatabase` drops
    `block_rules` and `history_events` (Review Focus).
  - rulesRepo with an in-memory fake db (pattern of `__tests__/sync-engine.test.ts`): `setBlocked(db,'instagram.reels',true,'sleep')`
    then `setBlocked(...,false)` → `getAll` shows `blocked:false, note:'sleep'`.
  - historyRepo: adding the same `nativeEventId` twice leaves one row (assert the SQL uses `INSERT OR IGNORE`
    and the fake dedupes on it).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Keep the `sync_queue` table.
- [ ] **Step 4:** Run → PASS. Commit `feat(db): schema v2 with block rules and history`.

### Task 4: Focus settings and phase math (TS)

**Files:**
- Create: `src/features/focus/focusSetsStore.ts` (persisted Zustand via `persistStorage`), `src/features/focus/phase.ts`,
  `src/features/focus/types.ts`, `src/features/focus/index.ts`
- Test: `__tests__/features-focus-phase.test.ts`, `__tests__/features-focus-sets.test.ts`

**Interfaces:**
- Produces:
  - `interface FocusSet { id: string; name: string; workMinutes: number; breakMinutes: number; laps: number; blockMessages: boolean }`
    (`laps: 0` = until I stop)
  - `useFocusSets` store: `sets: FocusSet[]` (the three starter sets), `addSet(s: Omit<FocusSet,'id'>): string`,
    `updateSet(id, patch)`, `removeSet(id)`; clamps work to 5–180 and break to 5–60 (rounded to 5), laps to 0–8,
    trims the name and falls back to "Focus set" when empty.
  - `interface SessionSnapshot { setId: string; setName: string; workMs: number; breakMs: number; laps: number; activeElapsedMs: number; capturedAtMs: number; paused: boolean; blockMessages: boolean }`
    (`activeElapsedMs` = running time excluding pauses at `capturedAtMs`, in the native clock's time base)
  - `type Phase = 'work' | 'break'`
  - `function phaseAt(s: SessionSnapshot, nowMs: number): { phase: Phase | 'done'; lap: number; remainingMs: number; lastLap: boolean }`
    (lap is 1-based; when paused, time does not advance past `capturedAtMs`; with `laps > 0` the result is
    `'done'` once `activeElapsedMs ≥ laps·work + (laps−1)·break`, since the last lap has no break)

- [ ] **Step 1: Failing tests** (work 60 min = 3 600 000, break 5 min = 300 000):
  - laps 0: at 0 → `{phase:'work', lap:1, remainingMs:3600000, lastLap:false}`; at 3 600 000 → `{phase:'break', lap:1, remainingMs:300000}`;
    at 3 900 000 → `{phase:'work', lap:2, remainingMs:3600000}`
  - laps 2: at 3 900 000 → `{phase:'work', lap:2, lastLap:true}`; at 7 500 000 (2·60 + 1·5 min) → `{phase:'done'}`
  - laps 1: at 3 600 000 → `'done'` (no break after the only lap)
  - paused snapshot with `activeElapsedMs: 600000`, now = captured + 999 999 → `remainingMs: 3000000`
  - sets: three starter sets in order Study, Exercise, Project work; `addSet({workMinutes: 3, breakMinutes: 61, laps: 9, name: '  '})`
    stores 5 / 60 / 8 / "Focus set"; `removeSet` drops it
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS. Commit `feat(focus): focus sets and phase math`.

### Task 5: Policy compiler

**Files:**
- Create: `src/features/rules/policy.ts`
- Modify: `src/features/rules/index.ts`
- Test: `__tests__/features-rules-policy.test.ts`

**Interfaces:**
- Consumes: `APPS`, `DETECTION` (Task 2), `BlockRule` (Task 3).
- Produces (the JSON contract native parses in Task 6; field names are fixed):
  ```ts
  interface BlockerPolicy {
    version: 1;
    apps: { appId: AppId; packages: string[]; tabBarViewIds: string[] }[];
    sections: { id: SectionId; appId: AppId; label: string; isMessages: boolean; wholeApp: boolean;
                matcher: SectionMatcher | null }[];
    normalBlocks: { sectionId: SectionId; note: string | null }[];
  }
  function compilePolicy(rules: BlockRule[]): BlockerPolicy
  ```
  Focus settings are **not** in the policy; they travel with `startSession` (Task 8) so a running session is a frozen snapshot.

- [ ] **Step 1: Failing tests:** no rules → `normalBlocks: []`, six apps, every catalog section present; a blocked
  `instagram.reels` with note `'sleep'` → `normalBlocks: [{sectionId:'instagram.reels', note:'sleep'}]`; an unblocked
  rule with a note is not in `normalBlocks`; `JSON.parse(JSON.stringify(p))` deep-equals `p`.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit `feat(rules): compile blocker policy`.

### Task 6: Native module scaffold and pure decision logic (Kotlin)

**Files:**
- Create via `npx create-expo-module@latest --local focus-blocker` → `modules/focus-blocker/` (keep `index.ts`,
  `expo-module.config.json`, `android/`; delete iOS/web stubs)
- Create: `modules/focus-blocker/android/src/main/java/expo/modules/focusblocker/{Policy.kt,Matcher.kt,Decision.kt,SessionClock.kt}`
- Test: `modules/focus-blocker/android/src/test/java/expo/modules/focusblocker/{DecisionTest.kt,SessionClockTest.kt,MatcherTest.kt}`
- Modify: `modules/focus-blocker/android/build.gradle` (`testImplementation 'junit:junit:4.13.2'`, `'org.json:json:20240303'`)

**Interfaces:**
- Consumes: `BlockerPolicy` JSON (Task 5), `SessionSnapshot` semantics (Task 4).
- Produces (Kotlin):
  - `Policy.parse(json: String): Policy` (data classes mirroring `BlockerPolicy`)
  - `data class NodeInfo(val viewId: String?, val contentDescription: String?, val text: String?, val selected: Boolean)`
  - `Matcher.match(policy, packageName: String, nodes: List<NodeInfo>): Set<String>` (matched section ids)
  - `sealed class BlockDecision { object Hide; data class Cover(val sectionId: String, val fullScreen: Boolean, val note: String?, val allowBypass: Boolean) }`
  - `data class ActiveSession(val phase: Phase, val blockMessages: Boolean)` with `enum class Phase { WORK, BREAK }`
    (a paused session reports the phase it was paused in)
  - `Decision.decide(policy, packageName, matched: Set<String>, session: ActiveSession?, allowances: Map<String, Long>, nowElapsed: Long): BlockDecision`
  - `class SessionClock(setId, setName, workMs, breakMs, laps, blockMessages)`, with `start(nowElapsed)`, `pause/resume(nowElapsed)`,
    `phaseAt(nowElapsed): PhaseInfo(phase, lap, remainingMs, lastLap)` where `phase` is `WORK`, `BREAK` or `DONE`
    (same lap math as Task 4's `phaseAt`; `laps = 0` never reaches `DONE`), `checkpoint(nowElapsed): Persisted`,
    `SessionClock.restore(p: Persisted, nowElapsed: Long, bootChanged: Boolean)`.
    Rule: after a reboot (`bootChanged`), resume from the persisted `activeElapsedMs` with a new base, so no
    progress beyond the last checkpoint is counted. Checkpoint every 30 s and at each phase change.

`decide` rules, in order:
1. Package not in policy → `Hide`.
2. Session in **break** → `Hide`.
3. Session in **work** (running or paused): if `blockMessages` → `Cover(appId.app, fullScreen=true, null, false)`.
   Else: Messenger → `Hide`; matched includes an `isMessages` section → `Hide`; otherwise `Cover(appId.app, fullScreen=false, null, false)`.
4. No session: whole-app section in `normalBlocks` and no live allowance → `Cover(appId.app, true, note, true)`;
   else first matched section in `normalBlocks` without a live allowance (`allowances[id] > nowElapsed`) →
   `Cover(id, false, note, true)`; else `Hide`.

- [ ] **Step 1: Failing JUnit tests** for every rule above, plus Review Focus: no blocked match → `Hide`; allowance
  expired at `until + 1` → `Cover`; reboot restore never yields more `remainingMs` gone than before; `Matcher`
  matches on viewId, contentDescription, and selected tab label, and ignores unselected tab labels.
- [ ] **Step 2:** `npx expo prebuild -p android` then `cd android && .\gradlew :focus-blocker:testDebugUnitTest`
  (confirm the Gradle project name with `.\gradlew projects`). Expected: FAIL.
- [ ] **Step 3:** Implement the four files.
- [ ] **Step 4:** Tests PASS. Commit `feat(native): focus-blocker module with policy, matcher, decision and session clock`.

### Task 7: Accessibility service and block overlay

**Files:**
- Create: `.../focusblocker/{BlockerAccessibilityService.kt,BlockOverlay.kt,BlockerStore.kt,FocusBlockerModule.kt}`
  (module exposes only `setPolicy(json)`, `getStatus()` and `openAccessibilitySettings()` for now, plus
  `modules/focus-blocker/index.ts` typings for them),
  `modules/focus-blocker/android/src/main/res/xml/focus_blocker_accessibility.xml`,
  `modules/focus-blocker/android/src/main/res/values/strings.xml`,
  `modules/focus-blocker/android/src/main/AndroidManifest.xml` (service with `BIND_ACCESSIBILITY_SERVICE`)

**Interfaces:**
- Consumes: `Policy`, `Matcher`, `Decision`, `SessionClock` (Task 6).
- Produces: `BlockerStore` (SharedPreferences `focus_blocker`): `policyJson`, `session: Persisted?`,
  `allowances: Map<String, Long>`, `appendEvent(type: String, sectionId: String?, note: String?)`, `drainEvents(): List<JSONObject>`
  (each event has a UUID `id` and `at` epoch ms). Event types: `bypass`, `session_ended_early`, `session_completed`.

- [ ] **Step 1:** Accessibility XML: `packageNames` = the six packages (both TikTok ids), events
  `typeWindowStateChanged|typeWindowContentChanged`, `flagReportViewIds|flagRetrieveInteractiveWindows`,
  `canRetrieveWindowContent=true`, `notificationTimeout=150`, description string explaining the purpose.
- [ ] **Step 2:** Service: on event, debounce 150 ms, walk the active window (cap 400 nodes) into `NodeInfo`, run
  `Matcher` + `Decision`, then `BlockOverlay.show/hide`. Whenever a `Cover` relies on an allowance or on the session
  phase, post a recheck at the allowance expiry / phase end (Review Focus).
- [ ] **Step 3:** Overlay (`TYPE_ACCESSIBILITY_OVERLAY`, native views, colours from `src/shared/theme/palette.js`
  copied into `colors.xml`): section label, note, **Go back** (`performGlobalAction(GLOBAL_ACTION_BACK)` then hide),
  and when `allowBypass` **Let me in for 5 min**, disabled for 10 s with the countdown in its label; on tap store an
  allowance `now + 300_000` and append a `bypass` event. When not full screen, size the window to end at the top of
  the tab-bar node found via `tabBarViewIds` (fallback: full screen).
- [ ] **Step 4: Manual check on the phone:** from a temporary button on the Settings screen, call
  `setPolicy` with `compilePolicy([{ sectionId: 'instagram.reels', blocked: true, note: 'test', blockedSince: null }])`
  (remove the button before committing); enable the service, block Instagram Reels, open Reels → cover
  with tab bar visible; tap Messages → cover hides; "Let me in" after 10 s → allowed, re-covers after 5 min.
- [ ] **Step 5:** Gradle unit tests still pass. Commit `feat(native): accessibility service and block overlay`.

### Task 8: Focus timer service, boot receiver and the JS bridge

**Files:**
- Create: `.../focusblocker/{FocusTimerService.kt,BootReceiver.kt}`,
  `src/core/blocker/nativeBlocker.ts`, `src/core/blocker/useBlockerStatus.ts`, `__mocks__/focus-blocker.ts`
- Modify: `FocusBlockerModule.kt` and `modules/focus-blocker/index.ts` (add the session, permission, drain and
  event APIs below); module `AndroidManifest.xml` (foreground service `foregroundServiceType="specialUse"` with
  `PROPERTY_SPECIAL_USE_FGS_SUBTYPE`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`,
  `RECEIVE_BOOT_COMPLETED`, boot receiver), `jest.config.js` (map `focus-blocker` to the mock)
- Test: `__tests__/core-blocker.test.ts`

**Interfaces:**
- Consumes: `BlockerStore`, `SessionClock` (Tasks 6–7), `BlockerPolicy`, `SessionSnapshot` (Tasks 4–5).
- Produces (TS, `src/core/blocker`, the only place JS touches the module):
  ```ts
  interface BlockerStatus { accessibilityEnabled: boolean; notificationsGranted: boolean; batteryUnrestricted: boolean; session: SessionSnapshot | null; nowMs: number }
  interface NativeEvent { id: string; type: 'bypass' | 'session_ended_early' | 'session_completed'; sectionId: string | null; note: string | null; setName: string | null; lap: number | null; at: number }
  setPolicy(policy: BlockerPolicy): Promise<void>
  startSession(set: FocusSet): Promise<void>   // native freezes a copy; editing the set later doesn't touch it
  pauseSession(): Promise<void>; resumeSession(): Promise<void>; endSessionEarly(): Promise<void>
  getStatus(): Promise<BlockerStatus>; drainEvents(): Promise<NativeEvent[]>
  openAccessibilitySettings(): void; openAppInfo(): void; openBatterySettings(): void
  addStatusListener(cb: (s: BlockerStatus) => void): { remove(): void }
  useBlockerStatus(): BlockerStatus | null   // refreshes on app foreground and on native events
  ```
  `SessionSnapshot.capturedAtMs` and `BlockerStatus.nowMs` are both `elapsedRealtime`, so `phaseAt` can run in JS.
  `setPolicy`, `getStatus` and `openAccessibilitySettings` already exist from Task 7; this task adds the rest.

- [ ] **Step 1: Failing test** (`core-blocker.test.ts`, against the Jest mock): `setPolicy` sends
  `JSON.stringify(policy)`; `startSession` passes the set's id, name, minutes, laps and messages switch through unchanged; `useBlockerStatus` re-reads status when
  `AppState` becomes `active`.
- [ ] **Step 2–4:** FAIL → implement TS wrapper + mock → PASS.
- [ ] **Step 5:** Kotlin: timer service shows a pinned notification with a counting-down chronometer
  (`setUsesChronometer(true)`, `setChronometerCountDown(true)`) titled "{Set}: work, lap N of M" / "{Set}: break" (no "of M" when laps = 0), updated only at
  phase changes; vibrate + notify at each change; checkpoint every 30 s. While a session runs, if the accessibility
  service is off, post a high-priority "Blocker is off" notification. `BootReceiver` restores a persisted session
  (`bootChanged = true`) and restarts the service. `endSessionEarly` appends `session_ended_early` with the set name and current lap. When
  `phaseAt` reaches `DONE` the service appends `session_completed` (set name, lap = laps), clears the session,
  notifies "Finished {Set}" and stops itself; the check runs at each phase-change alarm and on restore after a reboot.
- [ ] **Step 6: Manual check:** start a set with 5-min work / 5-min break / 2 laps; Instagram fully covered in work, free in
  break; reboot during work → session resumes with remaining time ≥ before reboot minus 30 s.
- [ ] **Step 7:** Commit `feat(native): focus timer service, boot restore and JS bridge`.

### Task 9: Policy sync and history drain (JS glue)

**Files:**
- Create: `src/features/rules/useRules.ts` (load rules, toggle, push policy), `src/features/history/drainNativeEvents.ts`
- Modify: `app/_layout.tsx` (mount a `BlockerBootstrap` that pushes the policy once on start and drains events on
  start/foreground), feature `index.ts` files
- Test: `__tests__/features-history-drain.test.ts`, `__tests__/features-rules-use-rules.test.tsx`

**Interfaces:**
- Consumes: `rulesRepo`, `historyRepo`, `compilePolicy`, `setPolicy`, `drainEvents`, `useBlockerStatus`.
- Produces:
  - `useRules(): { rules: Record<SectionId, BlockRule>; locked: boolean; block(id, note: string | null): Promise<void>; unblock(id): Promise<void> }`
    — `locked` is true while `status.session` is non-null; `block`/`unblock` reject when locked; `unblock` writes a
    `rule_disabled` history event carrying the current note; both call `setPolicy(compilePolicy(...))`.
  - `drainNativeEvents(db): Promise<number>` — maps each `NativeEvent` to `historyRepo.add` with `nativeEventId = event.id`;
    session events store `note` as the history text: `"Finished {setName}, {lap} laps"` / `"Ended {setName} early, lap {lap}"`.

- [ ] **Step 1: Failing tests:** draining the same two events twice leaves two history rows (Review Focus);
  `unblock` adds `rule_disabled` with the note; `block` while locked rejects and doesn't call `setPolicy`.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit `feat: sync policy to native and drain native events into history`.

### Task 10: Screens: Focus (home), Rules, History, Settings, Onboarding

Load `impeccable` (Operate mode) + `ui-ux-pro-max` before UI edits; NativeWind + palette, no hex in features.

**Files:**
- Create: `src/features/focus/FocusScreen.tsx`, `src/features/focus/EndEarlyDialog.tsx`,
  `src/features/rules/RulesScreen.tsx`, `src/features/rules/NoteSheet.tsx`, `src/features/rules/UnblockDialog.tsx`,
  `src/features/history/HistoryScreen.tsx`, `src/features/onboarding/{OnboardingScreen.tsx,index.ts}`,
  `src/shared/ui/CountdownButton.tsx`, `app/(tabs)/{rules,history}.tsx`, `app/onboarding.tsx`
- Modify: `app/(tabs)/_layout.tsx` (tabs: Focus, Rules, History, Settings), `app/(tabs)/index.tsx` → `FocusScreen`,
  `src/features/settings/SettingsScreen.tsx` (Focus sets list with Edit + "Add a set", locked during a session;
  remove sign-in/sync rows), new `src/features/focus/FocusSetSheet.tsx` (name, work/break/laps steppers, messages
  switch, Save / Delete), delete `src/features/home/`
- Test: `__tests__/shared-countdown-button.test.tsx`, `__tests__/features-rules-screen.test.tsx`

**Interfaces:**
- Consumes: everything above.
- Produces: `CountdownButton({ seconds: number; label: string; onPress(): void })` — disabled with `"{label} ({n}s)"` until 0.

Copy fixed by the spec: note sheet title **"Why are you blocking this?"**; unblock dialog **"You blocked {Section} on {Mon D}"**,
buttons **"Keep it blocked"** / **"Turn off anyway"** (10 s); focus buttons **Start** (one per set), **Pause**, **End early** (10 s); set editor title **"Edit {Set}"** / **"New focus set"**, laps value **"Until I stop"** for 0.

- [ ] **Step 1: Failing tests:** `CountdownButton` with `seconds=10` is disabled and shows "(10s)", enabled after
  advancing fake timers 10 s; RulesScreen: toggling Reels on opens the note sheet, toggling off shows the saved note,
  all switches disabled when a session is running (mocked status).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Onboarding (shown when any permission is missing; home banner when accessibility is off): notifications
  (`PermissionsAndroid.POST_NOTIFICATIONS`), restricted settings + accessibility with the One UI 6 paths from the
  spec, battery *Unrestricted* + *Never sleeping apps*, each with live status from `useBlockerStatus`.
- [ ] **Step 6: Manual check on phone** of every screen in light and dark. Commit `feat(ui): focus, rules, history, settings and onboarding screens`.

### Task 11: Capture real detection rules on the phone

**Files:**
- Modify: `src/features/rules/detection/*.ts` (replace every `TODO(capture)`)
- Create: `docs/detection-capture.md` (procedure + app versions captured), `docs/manual-test-checklist.md`

- [ ] **Step 1:** For each app and section, open it on the phone and run
  `adb shell uiautomator dump /sdcard/d.xml && adb pull /sdcard/d.xml captures/<app>-<section>.xml`
  (`captures/` git-ignored). Record the app version from `adb shell dumpsys package <pkg> | findstr versionName`.
- [ ] **Step 2:** Pick stable matchers per section (prefer resource ids; then content descriptions; selected tab
  label last) and each app's tab-bar view id. Update the data files; `features-rules-catalog` tests still pass.
- [ ] **Step 3:** Run the manual checklist (every section: blocked → cover with tab bar, unblocked → free; Work, Break,
  pause, end early, reboot, blocker-off alert). Record pass/fail per row in the checklist file.
- [ ] **Step 4:** Commit `feat(rules): detection rules captured on device`.

### Task 12: Release build and wrap-up

- [ ] **Step 1:** `cd android && .\gradlew assembleRelease` (debug-keystore signing is fine for personal sideloading;
  document it), `adb install -r app\build\outputs\apk\release\app-release.apk`.
- [ ] **Step 2:** The release app works without Metro running: blocking, timer, reboot restore.
- [ ] **Step 3:** Update `README.md` (what the app is, setup link, rebuild-to-fix-detections note) and `CLAUDE.md`
  (`modules/focus-blocker`, `src/core/blocker` in the architecture tree).
- [ ] **Step 4:** `npm run typecheck && npm run lint && npm test` and Gradle unit tests pass; run `/code-review` on the
  branch; `graphify update .`. Commit `docs: release build and project docs`.
