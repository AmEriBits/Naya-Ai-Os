import {
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function App() {
  const completeOnboarding = () => {};

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Image
          source={require("./assets/goshop-wordmark.png")}
          accessibilityLabel="GoShop"
          resizeMode="contain"
          style={styles.wordmark}
        />
        <Text style={styles.eyebrow}>HOUSEHOLD OS</Text>
        <Text style={styles.title}>Your home, in rhythm.</Text>
        <Text style={styles.copy}>
          The GoShop mobile app is ready for laptop browser testing.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={completeOnboarding}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Open the GoShop demo</Text>
        </Pressable>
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
  button: {
    backgroundColor: "#163B35",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
