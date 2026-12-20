// Les pièces Material 3 Expressive de Featness : formes pleines, surfaces tonales, Google Sans Flex.
import { type AndroidSymbol, type SFSymbol, SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { type ColorValue, Pressable, Text, TextInput, type TextInputProps, type TextProps, View } from "react-native";

import { tick } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const FAMILY = {
  r: "GoogleSansFlex_400Regular",
  m: "GoogleSansFlex_500Medium",
  sb: "GoogleSansFlex_600SemiBold",
  b: "GoogleSansFlex_700Bold",
  x: "GoogleSansFlex_800ExtraBold",
} as const;

export const font = FAMILY;

interface TProps extends TextProps {
  /** Graisse : r 400, m 500, sb 600, b 700, x 800. */
  w?: keyof typeof FAMILY;
  className?: string;
}

export function T({ w = "r", className, style, ...props }: TProps) {
  return <Text className={cn("text-[17px] leading-[22px] text-foreground", className)} style={[{ fontFamily: FAMILY[w] }, style]} {...props} />;
}

export function Icon({ sf, md, size = 24, color }: { sf: SFSymbol; md: AndroidSymbol; size?: number; color?: ColorValue }) {
  const c = useThemeColors();
  return <SymbolView name={{ ios: sf, android: md, web: md }} size={size} tintColor={color ?? c.foreground} />;
}

interface PillProps {
  label: string;
  onPress: () => void;
  variant?: "filled" | "tonal" | "text" | "danger";
  /** lg : le grand bouton expressif de l'action principale. */
  size?: "md" | "lg";
  icon?: { sf: SFSymbol; md: AndroidSymbol };
  disabled?: boolean;
  className?: string;
}

const pillFill = {
  filled: "bg-primary active:opacity-85",
  tonal: "bg-secondary active:opacity-80",
  text: "active:bg-muted",
  danger: "bg-destructive/10 active:bg-destructive/20",
};
const pillText = {
  filled: "text-primary-foreground",
  tonal: "text-secondary-foreground",
  text: "text-primary",
  danger: "text-destructive",
};

export function Pill({ label, onPress, variant = "filled", size = "md", icon, disabled, className }: PillProps) {
  const c = useThemeColors();
  const tint = { filled: c.primaryForeground, tonal: c.secondaryForeground, text: c.primary, danger: c.destructive }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn(
        "flex-row items-center justify-center gap-stack rounded-full px-6",
        size === "lg" ? "min-h-[64px]" : "min-h-[48px]",
        pillFill[variant],
        disabled && "opacity-40",
        className,
      )}
    >
      {icon ? <Icon {...icon} size={size === "lg" ? 24 : 20} color={tint} /> : null}
      <T w="sb" className={cn(size === "lg" ? "text-[20px] leading-[26px]" : "text-[15px] leading-[20px]", pillText[variant])}>
        {label}
      </T>
    </Pressable>
  );
}

export function IconBtn({ sf, md, label, onPress, tone = "muted" }: { sf: SFSymbol; md: AndroidSymbol; label: string; onPress: () => void; tone?: "muted" | "tonal" | "plain" }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={cn(
        "h-[48px] w-[48px] items-center justify-center rounded-full active:opacity-70",
        tone === "muted" && "bg-muted",
        tone === "tonal" && "bg-secondary",
      )}
    >
      <Icon sf={sf} md={md} size={22} color={tone === "tonal" ? c.secondaryForeground : c.foreground} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("min-h-[44px] items-center justify-center rounded-control px-4 active:opacity-70", selected ? "bg-primary" : "bg-muted")}
    >
      <T w="m" className={cn("text-[15px] leading-[20px]", selected ? "text-primary-foreground" : "text-foreground")}>
        {label}
      </T>
    </Pressable>
  );
}

interface FieldProps extends TextInputProps {
  label: string;
  unit?: string;
  className?: string;
  big?: boolean;
}

/** Champ rempli Material : le libellé au-dessus de la valeur, l'unité à droite sur la même ligne de base. */
export function Field({ label, unit, className, big, ...props }: FieldProps) {
  const c = useThemeColors();
  return (
    <View className={cn("rounded-control bg-input px-inset pb-2 pt-2", className)}>
      <T className="text-[13px] leading-[18px] text-muted-foreground">{label}</T>
      <View className="flex-row items-baseline gap-inline">
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={c.mutedForeground}
          className={cn("min-h-[40px] flex-1 p-0 text-foreground", big ? "text-[28px]" : "text-[17px]")}
          style={{ fontFamily: big ? FAMILY.b : FAMILY.m, fontVariant: ["tabular-nums"] }}
          {...props}
        />
        {unit ? <T className="text-[15px] text-muted-foreground">{unit}</T> : null}
      </View>
    </View>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <View className="mb-item mt-group min-h-[44px] flex-row items-center justify-between">
      <T w="b" accessibilityRole="header" className="flex-1 text-[22px] leading-[28px]">
        {children}
      </T>
      {action}
    </View>
  );
}

/** Une note de 0 à 5 choisie d'un toucher. */
export function Scale({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <View className="gap-stack">
      <T className="text-[15px] leading-[20px] text-muted-foreground">{label}</T>
      <View className="flex-row gap-stack">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${n} sur 5`}
            accessibilityState={{ selected: n === value }}
            onPress={() => {
              tick();
              onChange(n);
            }}
            className={cn("min-h-[44px] flex-1 items-center justify-center rounded-full active:opacity-70", n === value ? "bg-primary" : "bg-muted")}
          >
            <T w="sb" className={cn("text-[15px]", n === value ? "text-primary-foreground" : "text-foreground")}>
              {String(n)}
            </T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Un chiffre et son unité sur une même ligne de base. */
export function Figure({ value, unit, label, size = 28, className }: { value: string; unit?: string; label?: string; size?: number; className?: string }) {
  return (
    <View className={className}>
      <View className="flex-row items-baseline gap-inline">
        <T w="x" style={{ fontSize: size, lineHeight: size * 1.2, fontVariant: ["tabular-nums"], letterSpacing: size >= 34 ? -1 : 0 }}>
          {value}
        </T>
        {unit ? <T w="m" className="text-[15px] text-muted-foreground">{unit}</T> : null}
      </View>
      {label ? <T className="text-[13px] leading-[18px] text-muted-foreground">{label}</T> : null}
    </View>
  );
}
