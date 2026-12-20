# Featness

- The app is the Expo app under `expo/`; there is no backend. Why: the user wants it fully offline.
- Calculation rules (records, progressive overload, adaptive rest, sleep, usual slots, CSV) live in `expo/lib/engine/` as pure functions with no `react-native` import, covered by `bun test` from `expo/`. Why: rules must be testable apart from rendering.
- Data goes through `expo/lib/db/store.ts` only; it writes to SQLite (`lib/db/sqlite.ts`, loaded behind a native-module check) and falls back to AsyncStorage where SQLite is missing (Quick view). Tables and columns are declared once in `SCHEMA` in `lib/db/types.ts`. Why: one schema source, and the preview has no SQLite.
- Screens derive figures through `expo/lib/stats.ts`, never by computing inside components. Why: keeps rules out of rendering.
- UI text uses `T` and the parts in `expo/components/m3.tsx` (Google Sans Flex by family name per weight, never `font-bold`). Why: custom font weights need a family per weight on Android.
