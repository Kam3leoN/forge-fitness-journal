import { useState } from "react";

import { Field } from "@/components/m3";
import { num, parseNum } from "@/lib/format";

interface NumberFieldProps {
  label: string;
  unit?: string;
  value: number | null;
  onCommit: (value: number | null) => void;
  integer?: boolean;
  className?: string;
}

/** Un nombre tapé comme on veut (« 62,5 », « 62.5 kg ») et rangé proprement à la sortie du champ. */
export function NumberField({ label, unit, value, onCommit, integer, className }: NumberFieldProps) {
  const [text, setText] = useState(value === null ? "" : num(value));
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
        setText(parsed === null || parsed < 0 ? "" : num(integer ? Math.round(parsed) : parsed));
      }}
    />
  );
}
