// Les pièces Material 3 Expressive de Featness : formes pleines, surfaces tonales, Google Sans Flex.
import { type AndroidSymbol, type SFSymbol, SymbolView } from "expo-symbols";
import { type ReactNode, useState } from "react";
import { type ColorValue, Pressable, Text, TextInput, type TextInputProps, type TextProps, View } from "react-native";

import { tick } from "@/lib/haptics";
import { bareInput } from "@/lib/input";
import { t } from "@/lib/i18n";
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
export { bareInput };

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
  /** What a screen reader says, when the label shown is a short form. */
  a11y?: string;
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

export function Pill({ label, onPress, variant = "filled", size = "md", icon, disabled, className, a11y }: PillProps) {
  const c = useThemeColors();
  const tint = { filled: c.primaryForeground, tonal: c.secondaryForeground, text: c.primary, danger: c.destructive }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn(
        "flex-row items-center justify-center gap-stack rounded-full px-6",
        size === "lg" ? "min-h-[64px]" : "min-h-[52px]",
        pillFill[variant],
        disabled && "opacity-40",
        className,
      )}
    >
      {icon ? <Icon {...icon} size={size === "lg" ? 24 : 20} color={tint} /> : null}
      <T w="b" numberOfLines={1} className={cn("shrink", size === "lg" ? "text-[20px] leading-[26px]" : "text-[17px] leading-[22px]", pillText[variant])}>
        {label}
      </T>
    </Pressable>
  );
}

type IconTone = "muted" | "tonal" | "plain" | "filled" | "onPrimary";

/** Bouton d'icône : un grand carré arrondi, facile à toucher entre deux séries. */
export function IconBtn({ sf, md, label, onPress, tone = "muted", disabled }: { sf: SFSymbol; md: AndroidSymbol; label: string; onPress: () => void; tone?: IconTone; disabled?: boolean }) {
  const c = useThemeColors();
  const tint = { muted: c.foreground, tonal: c.secondaryForeground, plain: c.mutedForeground, filled: c.primaryForeground, onPrimary: c.primary }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn(
        "h-[52px] w-[52px] items-center justify-center rounded-[18px] active:opacity-70",
        tone === "muted" && "bg-card",
        tone === "tonal" && "bg-secondary",
        tone === "filled" && "bg-primary",
        tone === "onPrimary" && "bg-primary-foreground",
        disabled && "opacity-40",
      )}
    >
      <Icon sf={sf} md={md} size={24} color={tint} />
    </Pressable>
  );
}

/** Petit titre en capitales au-dessus d'un bloc. */
export function Eyebrow({ children, className }: { children: string; className?: string }) {
  return (
    <T w="b" className={cn("text-[13px] uppercase leading-[18px] text-muted-foreground", className)} style={{ letterSpacing: 0.8 }}>
      {children}
    </T>
  );
}

/** En-tête d'un onglet : sa pastille, son petit titre, son grand titre et son action. */
export function PageHeader({ icon, eyebrow, title, action }: { icon: { sf: SFSymbol; md: AndroidSymbol }; eyebrow: string; title: string; action?: ReactNode }) {
  const c = useThemeColors();
  return (
    <View className="mb-inset min-h-[64px] flex-row items-center gap-item">
      <View className="h-[56px] w-[56px] items-center justify-center rounded-full bg-card">
        <Icon {...icon} size={26} color={c.primary} />
      </View>
      <View className="flex-1">
        <Eyebrow className="text-primary">{eyebrow}</Eyebrow>
        <T w="x" accessibilityRole="header" numberOfLines={1} className="text-[34px] uppercase leading-[40px]" style={{ letterSpacing: -0.5 }}>
          {title}
        </T>
      </View>
      {action}
    </View>
  );
}

/** Une carte : la surface tonale aux grands coins. */
export function Panel({ children, className, tone = "card" }: { children: ReactNode; className?: string; tone?: "card" | "primary" | "tonal" }) {
  return <View className={cn("rounded-hero p-margin", tone === "card" && "bg-card", tone === "primary" && "bg-primary", tone === "tonal" && "bg-secondary", className)}>{children}</View>;
}

/** La pastille du jour dans une liste : le numéro, puis le jour. */
export function DateTile({ date, weekday }: { date: number; weekday: string }) {
  return (
    <View className="h-[60px] w-[56px] items-center justify-center rounded-[18px] bg-muted">
      <T w="x" className="text-[22px] leading-[26px]" style={{ fontVariant: ["tabular-nums"] }}>{String(date)}</T>
      <T className="text-[13px] leading-[16px] text-muted-foreground">{weekday}</T>
    </View>
  );
}

/** Une ligne « libellé … valeur » dans une carte. */
export function InfoRow({ label, value, detail, first }: { label: string; value: string; detail?: string; first?: boolean }) {
  return (
    <View className={cn("min-h-[52px] flex-row items-center gap-item py-stack", !first && "border-t-hairline border-border")}>
      <T className="flex-1 text-muted-foreground">{label}</T>
      <View className="items-end">
        <T w="b" style={{ fontVariant: ["tabular-nums"] }}>{value}</T>
        {detail ? <T className="text-[13px] leading-[18px] text-muted-foreground">{detail}</T> : null}
      </View>
    </View>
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
      className={cn("min-h-[48px] items-center justify-center rounded-full px-5 active:opacity-70", selected ? "bg-primary" : "bg-card")}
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

/** Champ rempli Material : le libellé au-dessus de la valeur, l'unité à droite ; le contour prend la couleur principale quand on y écrit. */
export function Field({ label, unit, className, big, onFocus, onBlur, style, ...props }: FieldProps) {
  const c = useThemeColors();
  const [focused, setFocused] = useState(false);
  return (
    <View className={cn("rounded-control border-2 bg-input px-inset pb-2 pt-2", focused ? "border-primary" : "border-transparent", className)}>
      <T className={cn("text-[13px] leading-[18px]", focused ? "text-primary" : "text-muted-foreground")}>{label}</T>
      <View className="flex-row items-baseline gap-inline">
        <TextInput
          accessibilityLabel={label}
          placeholder="–"
          placeholderTextColor={c.mutedForeground}
          selectionColor={c.primary}
          className={cn("min-h-[40px] flex-1 p-0 text-foreground", big ? "text-[28px]" : "text-[17px]")}
          style={[{ fontFamily: big ? FAMILY.b : FAMILY.m, fontVariant: ["tabular-nums"] }, bareInput, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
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
            accessibilityLabel={t("scale.a11y", { label, n })}
            accessibilityState={{ selected: n === value }}
            onPress={() => {
              tick();
              onChange(n);
            }}
            className={cn("min-h-[52px] flex-1 items-center justify-center rounded-[18px] active:opacity-70", n === value ? "bg-primary" : "bg-muted")}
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

/** Une ligne de réglage : son nom, une précision, et sa commande à droite ou dessous. */
export function SettingRow({ label, detail, children, below }: { label: string; detail?: string; children?: ReactNode; below?: boolean }) {
  return (
    <View className={cn("min-h-[56px] gap-stack py-stack", !below && "flex-row items-center")}>
      <View className={below ? undefined : "flex-1"}>
        <T w="m">{label}</T>
        {detail ? <T className="text-[15px] leading-[20px] text-muted-foreground">{detail}</T> : null}
      </View>
      {children}
    </View>
  );
}

/** Un groupe de réglages dans une même carte. */
export function Group({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={cn("gap-stack rounded-card bg-card px-inset py-item", className)}>{children}</View>;
}

/** A row that opens another screen: its icon, its name, what it holds, and a chevron. */
export function NavRow({ icon, label, detail, onPress, className }: { icon: { sf: SFSymbol; md: AndroidSymbol }; label: string; detail?: string; onPress: () => void; className?: string }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("min-h-[64px] flex-row items-center gap-item rounded-card bg-card px-inset py-stack active:opacity-80", className)}
    >
      <Icon {...icon} size={22} color={c.primary} />
      <View className="flex-1">
        <T w="b">{label}</T>
        {detail ? <T className="text-[15px] leading-[20px] text-muted-foreground">{detail}</T> : null}
      </View>
      <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
    </Pressable>
  );
}
