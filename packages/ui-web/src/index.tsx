import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
import { nayaTokens } from "@naya/design-tokens";

export function NayaButton({
  children,
  style,
  ...props
}: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>) {
  return (
    <button
      {...props}
      style={{
        background: nayaTokens.color.primary,
        color: "#ffffff",
        border: 0,
        borderRadius: nayaTokens.radius.md,
        padding: `${nayaTokens.spacing.sm}px ${nayaTokens.spacing.md}px`,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
