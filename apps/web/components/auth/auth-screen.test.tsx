import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import AuthScreen from "./auth-screen";

describe("auth screen", () => {
  it("keeps email, account creation, and Google actions available", () => {
    const html = renderToStaticMarkup(
      <AuthScreen
        email=""
        setEmail={vi.fn()}
        password=""
        setPassword={vi.fn()}
        signInRole="household"
        setSignInRole={vi.fn()}
        vendorBusinessName=""
        setVendorBusinessName={vi.fn()}
        onSubmit={vi.fn()}
        busy={false}
        error=""
        notice=""
        onGoogle={vi.fn()}
        onForgotPassword={vi.fn()}
        onCreateAccount={vi.fn()}
      />,
    );

    expect(html).toContain("Continue with Google");
    expect(html).toContain("Create household account");
    expect(html).toContain("Create vendor account");
    expect(html).toContain("Sign in as");
    expect(html).not.toContain('type="button" disabled=""');
  });
});
