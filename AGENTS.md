# Featness

- The app is the Expo app under `expo/`; there is no backend. Why: the user wants it fully offline.
- Calculation rules (records, progressive overload, adaptive rest, sleep, usual slots, CSV) live in `expo/lib/engine/` as pure functions with no `react-native` import, covered by `bun test` from `expo/`. Why: rules must be testable apart from rendering.
- Data goes through `expo/lib/db/store.ts` only; it writes to SQLite (`lib/db/sqlite.ts`, loaded behind a native-module check) and falls back to AsyncStorage where SQLite is missing (Quick view). Tables and columns are declared once in `SCHEMA` in `lib/db/types.ts`. Why: one schema source, and the preview has no SQLite.
- Screens derive figures through `expo/lib/stats.ts`, never by computing inside components. Why: keeps rules out of rendering.
- UI text uses `T` and the parts in `expo/components/m3.tsx` (Google Sans Flex by family name per weight, never `font-bold`). Why: custom font weights need a family per weight on Android.
- Every visible string goes through `t()`/`tn()` from `expo/lib/i18n`; `en.ts` holds the reference keys and `fr.ts` must define the same keys. Why: English is the default language and a missing key must fail the type check.
- Weights are stored in kg and distances in km; screens format and parse them through `expo/lib/format.ts` and `WeightField`. Why: the unit is a user option.
- User options are read through `usePrefs()` (`expo/lib/prefs.ts`), parsed by `lib/engine/prefs.ts` from the `settings` table. Why: one place for defaults.
- Secrets (lock code hash) go through `expo/lib/secure.ts`, never the `settings` table. Why: settings are exported and copied into snapshots.
- Optional native modules (health, biometrics, image picker, secure store, keep-awake, on-device model engine) load only in their `expo/lib/*.ts` wrapper behind a native-module check. Why: the installed shell may not include them yet.
- Colors come from `expo/lib/engine/scheme.ts` (Material Color Utilities, 2025 spec, plus the app's own palette) and reach the UI as CSS variables set on the root view by `lib/theme.ts`; components use the semantic utilities or `useThemeColors()`, never a fixed palette. Why: the theme is a user option.
- The tab bar is the app's own `components/nav-bar.tsx` on JS `Tabs` for every platform, fed by `lib/tabs.ts` (tabs, and the actions and sections of the More sheet), not `NativeTabs`. Why: the user asked for a Material 3 navigation bar whose last item opens a sheet, which the native bar cannot do.
- AI runs only on the phone through `expo/lib/llm.ts` (LiteRT-LM model files listed in `lib/engine/models.ts`); no code calls an online AI provider. Why: the user refused cloud AI APIs.
- Watch and phone health data is read only from Health Connect through `expo/lib/health.ts`, and turned into journal rows by pure functions in `lib/engine/health.ts`. Why: every vendor app writes there, and the app signs in to no account.
- Built-in exercises live in `expo/lib/engine/catalog.ts` and the program library in `lib/engine/programs.ts`, which refers to exercises by catalog id; `lib/programs.ts` turns a program's days into routines. Why: programs must stay valid in both languages and be checked by tests.
- Text inputs take `bareInput` from `expo/lib/input.ts` and show focus on their own container. Why: the browser's focus box showed as a black frame in Quick view.
