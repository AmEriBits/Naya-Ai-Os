import type { PropsWithChildren } from "react";
import { Pressable, Text } from "react-native";
import { nayaTokens } from "@naya/design-tokens";

export function NayaButton({
  children,
  onPress,
}: PropsWithChildren<{ onPress?: () => void }>) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        backgroundColor: nayaTokens.color.primary,
        borderRadius: nayaTokens.radius.md,
        paddingHorizontal: nayaTokens.spacing.md,
        paddingVertical: nayaTokens.spacing.sm,
      }}
    >
      <Text style={{ color: "#ffffff" }}>{children}</Text>
    </Pressable>
  );
}
