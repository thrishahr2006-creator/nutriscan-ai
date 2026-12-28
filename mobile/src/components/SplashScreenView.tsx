import React from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";

export function SplashScreenView() {
  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/icon.png")}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.title}>NutriScan AI</Text>
      <Text style={styles.subtitle}>AI Food Label & Drug–Food Safety</Text>
      <ActivityIndicator size="large" color="#6ee7b7" style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#064e3b",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  logo: {
    width: 148,
    height: 148,
    borderRadius: 32,
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 14,
    color: "#a7f3d0",
    marginTop: 6,
    textAlign: "center",
  },
  spinner: {
    marginTop: 28,
  },
});
