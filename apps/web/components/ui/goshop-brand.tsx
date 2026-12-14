export default function GoShopBrand({
  transparent = true,
  tone = "light",
  compact = false,
}: {
  transparent?: boolean;
  tone?: "light" | "dark";
  compact?: boolean;
}) {
  return (
    <picture
      className={`goshop-brand${transparent ? " goshop-brand-transparent" : ""}${
        transparent && tone === "dark" ? " is-on-dark" : ""
      }${compact ? " goshop-brand-compact" : ""}`}
    >
      {compact && (
        <source media="(max-width: 850px)" srcSet="/brands/goshop-icon.png" />
      )}
      <img
        src={
          transparent
            ? tone === "dark"
              ? "/brands/goshop-wordmark-light.png?v=3"
              : "/brands/goshop-wordmark-dark.png?v=1"
            : "/brands/goshop-wordmark-2.png"
        }
        alt="GoShop"
        width={1200}
        height={300}
        style={transparent ? { transition: "opacity 0.35s ease" } : undefined}
      />
    </picture>
  );
}
