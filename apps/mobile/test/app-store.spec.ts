import { beforeEach, describe, expect, it } from "vitest";
import { useAppStore } from "../src/store/app-store";

describe("app store", () => {
  beforeEach(() => {
    useAppStore.setState({ onboardingComplete: false });
  });

  it("marks onboarding complete", () => {
    useAppStore.getState().completeOnboarding();
    expect(useAppStore.getState().onboardingComplete).toBe(true);
  });
});
