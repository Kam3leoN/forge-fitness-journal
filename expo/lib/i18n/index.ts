// Every word the app shows. English is the reference: its keys are the keys.
import { locale } from "../locale";
import { en } from "./en";
import { fr } from "./fr";

export type Key = keyof typeof en;
type PluralBase = Key extends infer K ? (K extends `${infer B}_one` ? B : never) : never;

const tables = { en, fr } as const;
type Vars = Record<string, string | number>;

const fill = (text: string, vars?: Vars) => (vars ? text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? "")) : text);

export function t(key: Key, vars?: Vars): string {
  return fill(tables[locale.lang][key] ?? en[key], vars);
}

/** A counted phrase: "1 set", "3 sets". `{n}` is the count. */
export function tn(base: PluralBase, n: number, vars?: Vars): string {
  // French counts 0 and 1 as singular; English only 1.
  const one = locale.lang === "fr" ? n < 2 : n === 1;
  return t(`${base}_${one ? "one" : "other"}` as Key, { n, ...vars });
}
