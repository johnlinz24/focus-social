# Expo Boilerplate

A reusable, production-ready Expo starter template for iOS, Android, and Web.

## Included Stack

- **Navigation**: Expo Router (typed routes, 2-tab layout + modal route)
- **Styling & Theming**: NativeWind (Tailwind CSS) + neutral light/dark palette + Inter fonts
- **Client State**: Zustand with cross-platform persistence (`AsyncStorage` / `localStorage`)
- **Server Cache**: TanStack React Query
- **Local Database**: `expo-sqlite` with versioned migrations, `SQLiteErrorBoundary`, and offline `sync_queue`
- **Backend & Auth**: Supabase client (`expo-secure-store` on native, `localStorage` on web) + `useAuth` & `useSync` hooks
- **Reusable UI Primitives**: `ToastHost` (`showToast`), `BottomSheet`, `OptionSheet`, `SlideUpModal`, `DateQuickPicker`
- **Tooling**: TypeScript, ESLint, Jest (`jest-expo`), and EAS Build profiles (`eas.json`)

## Starting a New Project

1. Copy `.env.example` to `.env` and fill in your Supabase credentials (optional if building offline-only).
2. Update app identity in `package.json` (`name`) and `app.json` (`name`, `slug`, `scheme`, `ios.bundleIdentifier`, `android.package`).
3. Replace placeholder icons in `assets/images/`.
4. Run `eas init` when you're ready to link an EAS project.
5. Add your tables in `src/core/db/schema.ts` and bump `SCHEMA_VERSION` + `MIGRATIONS` as your schema evolves.

## Scripts

```bash
npm install
npm start            # Start Expo dev server
npm run android      # Run native Android build
npm run ios          # Run native iOS build
npm run web          # Start web dev server
npm run typecheck    # TypeScript check
npm run lint         # ESLint check
npm test             # Run Jest test suite
```

## Directory Structure

Feature-based layout; dependencies flow `app/ -> features -> shared -> core` (rules in `CLAUDE.md`, enforced by ESLint).

```text
app/                 # Expo Router routes only (layouts + screen re-exports)
src/core/            # db (SQLite), supabase client, query client, storage, preferences
src/shared/          # ui primitives, theme (palette, Colors, useColorScheme), lib (dates)
src/features/        # auth, sync, home, settings: each exposes a public index.ts
assets/              # Inter_24pt fonts & app icons
__tests__/           # Jest tests
```
