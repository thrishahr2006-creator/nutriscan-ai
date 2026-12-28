import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TabKey } from "../types";

interface BottomNavBarProps {
  activeTab: TabKey;
  isAdmin?: boolean;
  onSelect: (tab: TabKey) => void;
}

const ITEMS: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "home", label: "Home", icon: "home-outline", activeIcon: "home" },
  { key: "scan", label: "Scan", icon: "camera-outline", activeIcon: "camera" },
  { key: "health", label: "List", icon: "list-outline", activeIcon: "list" },
  { key: "account", label: "Account", icon: "person-outline", activeIcon: "person" },
];

export function BottomNavBar({ activeTab, isAdmin = false, onSelect }: BottomNavBarProps) {
  const visibleItems = isAdmin
    ? [...ITEMS, { key: "admin" as TabKey, label: "Admin", icon: "shield-checkmark-outline" as keyof typeof Ionicons.glyphMap, activeIcon: "shield-checkmark" as keyof typeof Ionicons.glyphMap }]
    : ITEMS;
  return (
    <View style={styles.bar}>
      {visibleItems.map((item) => {
        const active = item.key === activeTab;
        return (
          <TouchableOpacity
            key={item.key}
            style={styles.item}
            onPress={() => onSelect(item.key)}
            accessibilityRole="button"
            accessibilityLabel={item.label}
          >
            <Ionicons
              name={active ? item.activeIcon : item.icon}
              size={22}
              color={active ? "#059669" : "#64748b"}
            />
            <Text style={[styles.label, active && styles.activeLabel]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingVertical: 8,
    paddingBottom: 12,
    justifyContent: "space-around",
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: "500",
    color: "#64748b",
  },
  activeLabel: {
    color: "#059669",
    fontWeight: "700",
  },
});
