# Featness

- The app is the Expo app under `expo/`; there is no backend. Why: the user wants it fully offline.
- Calculation rules (records, progressive overload, adaptive rest, sleep, usual slots, CSV) live in `expo/lib/engine/` as pure functions with no `react-native` import, covered by `bun test` from `expo/`. Why: rules must be testable apart from rendering.
- Data goes through `expo/lib/db/store.ts` only; it writes to SQLite (`lib/db/sqlite.ts`, loaded behind a native-module check) and falls back to AsyncStorage where SQLite is missing (Quick view). Tables and columns are declared once in `SCHEMA` in `lib/db/types.ts`. Why: one schema source, and the preview has no SQLite.
- Screens derive figures through `expo/lib/stats.ts`, never by computing inside components. Why: keeps rules out of rendering.
- UI text uses `T` and the parts in `expo/components/m3.tsx` (Google Sans Flex by family name per weight, never `font-bold`). Why: custom font weights need a family per weight on Android.
- Every visible string goes through `t()`/`tn()` from `expo/lib/i18n`; `en.ts` holds the reference keys and `fr.ts` must define the same keys. Why: English is the default language and a missing key must fail the type check.
- Weights are stored in kg and distances in km; screens format and parse them through `expo/lib/format.ts` and `WeightField`. Why: the unit is a user option.
- User options are read through `usePrefs()` (`expo/lib/prefs.ts`), parsed by `lib/engine/prefs.ts` from the `settings` table. Why: one place for defaults.
- Secrets (lock code hash, AI provider key) go through `expo/lib/secure.ts`, never the `settings` table. Why: settings are exported and copied into snapshots.
- Optional native modules (health, biometrics, image picker, secure store, keep-awake) load only in their `expo/lib/*.ts` wrapper behind a native-module check. Why: the installed shell may not include them yet.
