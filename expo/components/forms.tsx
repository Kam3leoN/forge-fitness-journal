import { useState } from "react";
import { View } from "react-native";

import { Field, T } from "@/components/m3";
import { ageOn, birthDate, birthParts } from "@/lib/engine/birth";
import { formatClock, parseClock } from "@/lib/engine/time";
import { t, tn } from "@/lib/i18n";
import { fromKg } from "@/lib/engine/units";
import { numFine as num, parseNum, typedKg, wUnit } from "@/lib/format";

interface NumberFieldProps {
  label: string;
  unit?: string;
  value: number | null;
  onCommit: (value: number | null) => void;
  integer?: boolean;
  /** Shown without digit grouping: a year. */
  plain?: boolean;
  className?: string;
}

/** Un nombre tapé comme on veut (« 62,5 », « 62.5 kg ») et rangé proprement à la sortie du champ. */
export function NumberField({ label, unit, value, onCommit, integer, plain, className }: NumberFieldProps) {
  const show = (n: number) => (plain ? String(n) : num(n));
  const [text, setText] = useState(value === null ? "" : show(value));
  const commit = (raw: string) => {
    const parsed = parseNum(raw);
    const clean = parsed === null || parsed < 0 ? null : integer ? Math.round(parsed) : parsed;
    onCommit(clean);
  };
  return (
    <Field
      className={className}
      label={label}
      unit={unit}
      value={text}
      keyboardType={integer ? "number-pad" : "decimal-pad"}
      selectTextOnFocus
      onChangeText={(t) => {
        setText(t);
        commit(t);
      }}
      onBlur={() => {
        const parsed = parseNum(text);
        setText(parsed === null || parsed < 0 ? "" : show(integer ? Math.round(parsed) : parsed));
      }}
    />
  );
}

/** A weight kept in kilograms, typed and shown in the user's unit. */
export function WeightField({ label, value, onCommit, className }: Omit<NumberFieldProps, "unit" | "integer">) {
  const unit = wUnit();
  // The field starts again from the stored value when the unit changes.
  return <NumberField key={unit} className={className} label={label} unit={unit} value={value === null ? null : fromKg(value, unit)} onCommit={(v) => onCommit(v === null ? null : typedKg(v))} />;
}

/** The date of birth typed as day, month and year, with the age it gives; `onChange` gets "YYYY-MM-DD", or "" when the fields are emptied. */
export function BirthFields({ value, onChange }: { value: string; onChange: (birth: string) => void }) {
  const [parts, setParts] = useState(() => birthParts(value));
  const now = new Date();
  const birth = birthDate(parts.day, parts.month, parts.year, now);
  const age = birth ? ageOn(birth, now) : null;
  const complete = parts.day !== null && parts.month !== null && parts.year !== null && parts.year > 999;
  const set = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch };
    setParts(next);
    const valid = birthDate(next.day, next.month, next.year, new Date());
    if (valid) onChange(valid);
    else if (next.day === null && next.month === null && next.year === null) onChange("");
  };
  return (
    <View>
      <View className="flex-row gap-stack">
        <NumberField className="flex-1" integer label={t("profile.birthDay")} value={parts.day} onCommit={(day) => set({ day })} />
        <NumberField className="flex-1" integer label={t("profile.birthMonth")} value={parts.month} onCommit={(month) => set({ month })} />
        <NumberField className="flex-[1.4]" integer plain label={t("profile.birthYear")} value={parts.year} onCommit={(year) => set({ year })} />
      </View>
      {age !== null ? (
        <T accessibilityLiveRegion="polite" className="mt-inline text-[15px] leading-[20px] text-primary">{tn("years", age)}</T>
      ) : complete ? (
        <T accessibilityLiveRegion="polite" className="mt-inline text-[15px] leading-[20px] text-destructive">{t("profile.birthInvalid")}</T>
      ) : null}
    </View>
  );
}

/** The time of birth, optional: kept as "HH:MM" once it reads as a time, erased when emptied. */
export function BirthTimeField({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  const [text, setText] = useState(value);
  return (
    <Field
      label={t("profile.birthTime")}
      value={text}
      placeholder="14:30"
      keyboardType="numbers-and-punctuation"
      onChangeText={(next) => {
        setText(next);
        const minutes = parseClock(next);
        if (minutes !== null) onChange(formatClock(minutes));
        else if (next.trim() === "") onChange("");
      }}
      onBlur={() => {
        const minutes = parseClock(text);
        setText(minutes === null ? "" : formatClock(minutes));
      }}
    />
  );
}
