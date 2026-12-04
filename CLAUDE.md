# focus-social

Expo (SDK 57) + React Native 0.86 app for iOS, Android and web. TypeScript strict, Expo Router, NativeWind,
Zustand, TanStack Query, expo-sqlite (offline-first) and Supabase.

## Commands

```bash
npm start            # Expo dev server
npm run web          # web dev server
npm run typecheck    # tsc --noEmit
npm run lint         # expo lint (also enforces the architecture boundaries below)
npm test             # jest (jest-expo)
```

Before calling any change done: `npm run typecheck`, `npm run lint` and `npm test` all pass.

## Architecture

Feature-based, four layers. Dependencies point one way only:

```text
app/  ->  src/features/  ->  src/shared/  ->  src/core/
```

```text
app/                    # Expo Router routes ONLY: layouts + one-line screen re-exports
src/
  core/                 # infrastructure, no UI opinions, no app features
    db/                 #   SQLite schema, migrations, queries, useDatabase, SQLiteErrorBoundary
    supabase/client.ts  #   Supabase client + isSupabaseConfigured
    query/              #   TanStack QueryClient
    storage/            #   persistStorage (AsyncStorage / localStorage)
    preferences/        #   settingsStore (app-wide prefs: theme, autoSync)
  shared/               # reusable building blocks, know nothing about features
    ui/                 #   BottomSheet, OptionSheet, SlideUpModal, Toast(+toastStore), DateQuickPicker, ...
    theme/              #   palette.js, theme.ts (Colors), useColorScheme, useThemeColor
    lib/                #   pure helpers (dates, ...)
  features/<name>/      # one folder per product feature (auth, sync, home, settings, ...)
    index.ts            #   the feature's PUBLIC API, the only file others may import
    <Name>Screen.tsx    #   screens
    use<Thing>.ts       #   hooks
    <name>Store.ts      #   Zustand store, if the feature owns client state
    api.ts / queries.ts #   Supabase calls / React Query hooks / SQLite access for this feature
    types.ts
__tests__/              # jest tests (mirror src paths in file names, e.g. features-auth.test.ts)
```

### Rules (enforced by ESLint `no-restricted-imports` in `eslint.config.js`)

1. `core/` imports nothing from `shared/` or `features/`.
2. `shared/` imports nothing from `features/`. If shared code needs feature data, take it as props or a parameter.
3. Other code imports a feature only through its index: `@/features/auth`, never `@/features/auth/authStore`.
4. Inside a feature, import its own files with relative paths (`./authStore`).
5. Legacy root folders (`components/`, `hooks/`, `lib/`, `stores/`, `db/`, `constants/`) are gone; don't recreate them.

### Conventions

- `app/` files stay thin: a route file is `export default SomeScreen` from a feature. Layout files compose providers.
- Alias `@/*` maps to `src/*` (tsconfig, Jest and Metro). Use it for cross-layer imports.
- File names: components `PascalCase.tsx`, hooks `useThing.ts`, stores `thingStore.ts`, helpers `camelCase.ts`.
  Platform variants use suffixes: `useColorScheme.web.ts`, `IconSymbol.ios.tsx`.
- Named exports everywhere except Expo Router route files (they need `export default`).
- State: server data goes through TanStack Query; device-local data through SQLite (`core/db`); small client/UI
  state through a Zustand store. Writes that must reach Supabase go through the sync queue (`useOfflineQueue`).
- Styling: NativeWind classes; colours come from `shared/theme/palette.js` (Tailwind `app-*`) or `Colors` in
  `shared/theme/theme.ts`. No hard-coded hex values in features.
- New table: add it to `core/db/schema.ts`, bump `SCHEMA_VERSION` and add a `MIGRATIONS` step, add a migration test.
- New feature: create `src/features/<name>/index.ts` first, export only what other code needs, add the route in `app/`.
- Secrets only in `.env` (`EXPO_PUBLIC_*` values are bundled into the app, so never put private keys there).

### Skills to use here

- `vercel-react-native-skills` for React Native / Expo performance and patterns (lists, animations, native modules).
- `impeccable` + `ui-ux-pro-max` for any UI change; `tdd` for behaviour changes; `/code-review` before done.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
