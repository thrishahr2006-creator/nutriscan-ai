import React from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, View } from "react-native";

interface LoadingOverlayProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
}

export function LoadingOverlay({
  visible,
  title = "Please wait...",
  subtitle,
}: LoadingOverlayProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

interface InlineLoaderProps {
  label?: string;
}

export function InlineLoader({ label = "Loading..." }: InlineLoaderProps) {
  return (
    <View style={styles.inlineWrap}>
      <ActivityIndicator size="small" color="#059669" />
      <Text style={styles.inlineLabel}>{label}</Text>
    </View>
  );
}

export function SkeletonCard() {
  return (
    <View style={styles.skeletonCard}>
      <View style={[styles.skeletonLine, { width: "58%", height: 14 }]} />
      <View style={[styles.skeletonLine, { width: "86%", height: 10, marginTop: 10 }]} />
      <View style={[styles.skeletonLine, { width: "42%", height: 10, marginTop: 8 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 28,
    minWidth: 220,
    maxWidth: 320,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: "#475569",
    textAlign: "center",
    lineHeight: 18,
  },
  inlineWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  inlineLabel: {
    fontSize: 14,
    color: "#475569",
    fontWeight: "500",
  },
  skeletonCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  skeletonLine: {
    backgroundColor: "#e2e8f0",
    borderRadius: 6,
  },
});
