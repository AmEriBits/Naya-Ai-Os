"use client";

import { useEffect, useState, type CSSProperties } from "react";

import { ArrowRight } from "lucide-react";
import GoShopBrand from "@/components/ui/goshop-brand";

export default function LandingNav({
  onLogin,
  onStart,
  startLabel,
  isPricing = false,
  followSections = false,
}: {
  onLogin: () => void;
  onStart: () => void;
  startLabel: string;
  isPricing?: boolean;
  followSections?: boolean;
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [sectionAppearance, setSectionAppearance] = useState<{
    surface: string;
    tone: "light" | "dark";
  }>({ surface: "#f5f1e8", tone: "light" });
  const sectionHref = (section: string) =>
    isPricing ? `/#${section}` : `#${section}`;

  useEffect(() => {
    const updateHeader = () => setIsScrolled(window.scrollY > 24);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  useEffect(() => {
    if (!followSections) return;

    const root = document.querySelector<HTMLElement>(
      ".landing-page:not(.pricing-page)",
    );
    if (!root) return;

    let frame = 0;
    let lastSection: HTMLElement | null = null;
    const gradientSurfaces: Record<string, string> = {
      "landing-hero": "#163b35",
      "landing-workflow": "#123f34",
      "landing-ai": "#163b35",
      "landing-commitments": "#12251d",
      "landing-final": "#f3eee4",
    };

    const updateSurface = () => {
      frame = 0;
      const nav = root.querySelector<HTMLElement>(".landing-nav");
      if (!nav) return;

      const sampleY = Math.min(
        window.innerHeight - 1,
        nav.getBoundingClientRect().bottom + 2,
      );
      const point = document.elementFromPoint(window.innerWidth / 2, sampleY);
      const section = point?.closest<HTMLElement>("main > section");
      if (!section || !root.contains(section) || section === lastSection)
        return;
      lastSection = section;

      const sectionClass = Array.from(section.classList).find(
        (className) => gradientSurfaces[className],
      );
      const computedSurface = getComputedStyle(section).backgroundColor;
      const surface =
        section.dataset.navSurface ||
        (computedSurface !== "rgba(0, 0, 0, 0)" &&
        computedSurface !== "transparent"
          ? computedSurface
          : sectionClass
            ? gradientSurfaces[sectionClass]
            : getComputedStyle(root).backgroundColor || "#f5f1e8");
      const rgb = surface.startsWith("#")
        ? surface
            .slice(1)
            .match(/.{2}/g)
            ?.map((value) => parseInt(value, 16))
        : surface
            .match(/[\d.]+/g)
            ?.slice(0, 3)
            .map(Number);
      const luminance = rgb
        ? (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000
        : 245;
      const tone = luminance < 145 ? "dark" : "light";

      setSectionAppearance((current) =>
        current.surface === surface && current.tone === tone
          ? current
          : { surface, tone },
      );
    };

    const scheduleSurfaceUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateSurface);
    };

    updateSurface();
    window.addEventListener("scroll", scheduleSurfaceUpdate, { passive: true });
    window.addEventListener("resize", scheduleSurfaceUpdate);
    return () => {
      window.removeEventListener("scroll", scheduleSurfaceUpdate);
      window.removeEventListener("resize", scheduleSurfaceUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [followSections]);

  return (
    <header
      className={`landing-nav${isScrolled ? " is-scrolled" : ""}`}
      data-section-tone={followSections ? sectionAppearance.tone : undefined}
      data-follow-sections={followSections ? "true" : undefined}
      style={
        followSections
          ? ({
              "--nav-section-surface": sectionAppearance.surface,
            } as CSSProperties)
          : undefined
      }
    >
      <a href="/" className="brand">
        <GoShopBrand
          transparent
          tone={followSections ? sectionAppearance.tone : "light"}
        />
      </a>
      <nav aria-label="Main navigation">
        <a href={sectionHref("how-it-works")}>How it works</a>
        <a href={sectionHref("capabilities")}>Capabilities</a>
        <a href={sectionHref("goshop-ai")}>GoShop AI</a>
        <a href={sectionHref("for-everyone")}>For households & vendors</a>
        <a href="/pricing" aria-current={isPricing ? "page" : undefined}>
          Pricing
        </a>
      </nav>
      <div>
        <a
          className="landing-mobile-pricing"
          href="/pricing"
          aria-current={isPricing ? "page" : undefined}
        >
          Pricing
        </a>
        <button className="landing-login" onClick={onLogin}>
          Sign in
        </button>
        <button className="button button-primary" onClick={onStart}>
          {startLabel} <ArrowRight size={15} />
        </button>
      </div>
    </header>
  );
}
