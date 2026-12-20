import { Text as RNText, type TextProps as RNTextProps } from "react-native";

import { cn } from "@/lib/utils";

interface TextProps extends RNTextProps {
  variant?: "default" | "title" | "subtitle" | "caption";
}

const variantStyles = {
  default: "text-base text-foreground",
  title: "text-2xl text-foreground",
  subtitle: "text-lg text-foreground",
  caption: "text-sm text-muted-foreground",
};

const families = { default: "GoogleSansFlex_400Regular", title: "GoogleSansFlex_700Bold", subtitle: "GoogleSansFlex_600SemiBold", caption: "GoogleSansFlex_400Regular" };

export function Text({ variant = "default", className, style, ...props }: TextProps) {
  return <RNText className={cn(variantStyles[variant], className)} style={[{ fontFamily: families[variant] }, style]} {...props} />;
}
