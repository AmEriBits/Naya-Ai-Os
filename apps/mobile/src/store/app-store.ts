import { create } from "zustand";

type AppState = {
  onboardingComplete: boolean;
  completeOnboarding: () => void;
};

export const useAppStore = create<AppState>((set) => ({
  onboardingComplete: false,
  completeOnboarding: () => set({ onboardingComplete: true }),
}));
