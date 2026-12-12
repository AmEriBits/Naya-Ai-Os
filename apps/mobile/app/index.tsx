import { useQuery } from "@tanstack/react-query";
import { Image, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { NayaButton } from "@naya/ui-mobile";
import { api } from "../src/lib/api";
import { useAppStore } from "../src/store/app-store";

export default function MobileHome() {
  const onboardingComplete = useAppStore((state) => state.onboardingComplete);
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api.health(),
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Image
          source={require("../assets/goshop-wordmark.png")}
          accessibilityLabel="GoShop"
          resizeMode="contain"
          style={styles.wordmark}
        />
        <Text style={styles.eyebrow}>HOUSEHOLD OS</Text>
        <Text style={styles.title}>Household OS</Text>
        <Text style={styles.copy}>
          Expo Router, TanStack Query, Zustand, shared GoShop packages, and the
          modular-monolith API.
        </Text>
        <View style={styles.status}>
          <Text style={styles.statusLabel}>API STATUS</Text>
          <Text style={styles.statusText}>
            {health.isPending
              ? "Checking..."
              : health.isError
                ? "Unavailable"
                : health.data?.status}
          </Text>
        </View>
        <NayaButton onPress={completeOnboarding}>
          {onboardingComplete ? "Onboarding complete" : "Complete onboarding"}
        </NayaButton>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F1E8",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  wordmark: {
    width: 220,
    height: 55,
    alignSelf: "flex-start",
  },
  eyebrow: {
    color: "#163B35",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  title: {
    color: "#29343A",
    fontSize: 34,
    fontWeight: "700",
  },
  copy: {
    color: "#68766F",
    fontSize: 16,
    lineHeight: 24,
  },
  status: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
  },
  statusLabel: {
    color: "#68766F",
    fontSize: 11,
    fontWeight: "700",
  },
  statusText: {
    color: "#29343A",
    fontSize: 18,
    marginTop: 4,
  },
});
