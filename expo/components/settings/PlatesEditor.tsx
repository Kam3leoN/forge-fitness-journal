import { useState } from "react";
import { Pressable, View } from "react-native";

import { NumberField } from "@/components/forms";
import { Eyebrow, IconBtn, Pill, T } from "@/components/m3";
import { useToast } from "@/components/ui/Toast";
import { setSetting } from "@/lib/db/store";
import { addPlate, editPlate, type PlateSet, removePlate, togglePlate } from "@/lib/engine/plates";
import { numFine as num } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { cn } from "@/lib/utils";

/** The gym's plates: tap to use or set aside, and in edit mode correct a weight, remove a plate or add one. */
export function PlatesEditor() {
  const prefs = usePrefs();
  const toast = useToast();
  const unit = prefs.weightUnit;
  const lb = unit === "lb";
  const set: PlateSet = { all: lb ? prefs.plateSetLb : prefs.plateSetKg, available: lb ? prefs.platesLb : prefs.platesKg };
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [draft, setDraft] = useState<number | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  const save = (next: PlateSet) => {
    setSetting(lb ? "plateSetLb" : "plateSetKg", next.all.join(","));
    setSetting(lb ? "platesLb" : "platesKg", next.available.join(","));
  };
  const label = (plate: number) => `${num(plate)} ${unit}`;

  const add = () => {
    if (!fresh) return;
    save(addPlate(set, fresh));
    setFresh(null);
    setRound(round + 1);
  };
  const drop = (plate: number) => {
    const before = set;
    save(removePlate(set, plate));
    setPicked(null);
    toast.show({ message: t("plates.removed", { plate: label(plate) }), action: { label: t("common.undo"), onPress: () => save(before) } });
  };

  return (
    <View>
      <View className="mb-stack mt-inset min-h-[44px] flex-row items-center justify-between">
        <Eyebrow>{t("settings.plates")}</Eyebrow>
        <Pill
          variant="text"
          label={editing ? t("plates.done") : t("plates.edit")}
          onPress={() => {
            setEditing(!editing);
            setPicked(null);
          }}
        />
      </View>
      <View className="flex-row flex-wrap gap-stack">
        {set.all.map((plate) => {
          const on = set.available.includes(plate);
          const chosen = editing && picked === plate;
          return (
            <Pressable
              key={plate}
              accessibilityRole="button"
              accessibilityLabel={editing ? t("plates.editA11y", { plate: label(plate) }) : label(plate)}
              accessibilityState={{ selected: editing ? chosen : on }}
              onPress={() => {
                tick();
                if (!editing) return save(togglePlate(set, plate));
                setPicked(chosen ? null : plate);
                setDraft(plate);
              }}
              className={cn("min-h-[48px] items-center justify-center rounded-full border-2 px-5 active:opacity-70", on ? "bg-primary" : "bg-card", chosen ? "border-foreground" : "border-transparent")}
            >
              <T w="m" className={cn("text-[15px] leading-[20px]", on ? "text-primary-foreground" : "text-foreground")}>{label(plate)}</T>
            </Pressable>
          );
        })}
      </View>
      {set.all.length === 0 ? <T className="text-muted-foreground">{t("plates.empty")}</T> : null}

      {editing && picked !== null ? (
        <View className="mt-item flex-row items-center gap-stack">
          <NumberField key={`edit-${picked}`} className="flex-1" label={t("plates.weight")} unit={unit} value={picked} onCommit={setDraft} />
          <Pill
            label={t("common.save")}
            disabled={!draft || draft === picked}
            onPress={() => {
              if (draft) save(editPlate(set, picked, draft));
              setPicked(null);
            }}
          />
          <IconBtn sf="trash" md="delete" tone="plain" label={t("plates.delete", { plate: label(picked) })} onPress={() => drop(picked)} />
        </View>
      ) : null}

      {editing ? (
        <View className="mt-item flex-row items-center gap-stack">
          <NumberField key={`new-${round}`} className="flex-1" label={t("plates.add")} unit={unit} value={null} onCommit={setFresh} />
          <IconBtn sf="plus" md="add" tone="filled" label={t("plates.addA11y")} disabled={!fresh} onPress={add} />
        </View>
      ) : (
        <T className="mt-stack text-[13px] leading-[18px] text-muted-foreground">{t("plates.hint")}</T>
      )}
    </View>
  );
}
