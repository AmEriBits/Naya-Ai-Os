import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import SignupScreen from "./signup-screen";

function renderSignup(
  options: Partial<Parameters<typeof SignupScreen>[0]> = {},
) {
  return renderToStaticMarkup(
    <SignupScreen
      busy={false}
      error=""
      onSubmit={vi.fn()}
      defaultRole="household"
      workspaceConfigured
      {...options}
    />,
  );
}

describe("signup screen", () => {
  it("shows household onboarding fields by default", () => {
    const html = renderSignup();

    expect(html).toContain('aria-label="Account type"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('id="signup-household-name"');
    expect(html).toContain('id="signup-household-area"');
    expect(html).toContain('id="signup-family-size"');
    expect(html).not.toContain('id="signup-business-name"');
  });

  it("shows vendor application fields when vendor is selected as the starting role", () => {
    const html = renderSignup({ defaultRole: "vendor" });

    expect(html).toContain('id="signup-contact-name"');
    expect(html).toContain('id="signup-business-name"');
    expect(html).toContain('id="signup-phone"');
    expect(html).toContain('id="signup-category"');
    expect(html).toContain('id="signup-vendor-area"');
    expect(html).toContain("Vendor applications are reviewed");
    expect(html).not.toContain('id="signup-household-name"');
  });

  it("prevents account creation when the workspace is not configured", () => {
    const html = renderSignup({ workspaceConfigured: false });

    expect(html).toContain("Account creation is paused");
    expect(html).toContain('type="submit" disabled=""');
  });

  it("renders authentication errors for the user", () => {
    const html = renderSignup({ error: "That email is already registered." });

    expect(html).toContain("That email is already registered.");
  });
});
