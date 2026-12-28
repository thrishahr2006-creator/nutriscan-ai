import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { checkHealth, logoutUser } from "../services/api";
import { UserProfile } from "../types";
import { useToast } from "../components/ToastProvider";

interface AccountScreenProps {
  user: UserProfile;
  onLoggedOut: () => void;
}

export function AccountScreen({ user, onLoggedOut }: AccountScreenProps) {
  const [loggingOut, setLoggingOut] = useState(false);
  const [checking, setChecking] = useState(false);
  const [serverStatus, setServerStatus] = useState<string | null>(null);
  const toast = useToast();

  const handleLogout = async () => {
    const runLogout = async () => {
      setLoggingOut(true);
      try {
        await logoutUser();
        onLoggedOut();
      } finally {
        setLoggingOut(false);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm("Log out of NutriScan AI?")) {
        await runLogout();
      }
    } else {
      Alert.alert("Log Out", "Are you sure you want to log out?", [
        { text: "Cancel", style: "cancel" },
        { text: "Log Out", style: "destructive", onPress: runLogout },
      ]);
    }
  };

  const handlePing = async () => {
    setChecking(true);
    setServerStatus(null);
    try {
      const res = await checkHealth();
      const msg = `API: ${res.status} | DB: ${res.dbState || "ok"}`;
      setServerStatus(msg);
      toast.showSuccess("Backend connected: " + msg);
    } catch (err: any) {
      const msg = err?.message || "Cannot reach server";
      setServerStatus(`Offline: ${msg}`);
      toast.showError(`Backend offline: ${msg}`);
    } finally {
      setChecking(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Account</Text>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={32} color="#ffffff" />
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user.role.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Saved Allergens</Text>
          <Text style={styles.infoValue}>{user.allergens.length}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Active Medications</Text>
          <Text style={styles.infoValue}>
            {user.activeMedications.filter((m) => m.isActive).length}
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.pingBtn} onPress={handlePing} disabled={checking}>
        {checking ? (
          <ActivityIndicator size="small" color="#059669" />
        ) : (
          <Ionicons name="pulse-outline" size={18} color="#059669" />
        )}
        <Text style={styles.pingText}>{checking ? "Checking server..." : "Check Backend Status"}</Text>
      </TouchableOpacity>
      {serverStatus ? <Text style={styles.statusText}>{serverStatus}</Text> : null}

      <TouchableOpacity
        style={[styles.logoutBtn, loggingOut && styles.disabled]}
        onPress={handleLogout}
        disabled={loggingOut}
      >
        {loggingOut ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Ionicons name="log-out-outline" size={20} color="#ffffff" />
        )}
        <Text style={styles.logoutText}>{loggingOut ? "Logging out..." : "Log Out"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f1f5f9" },
  content: { padding: 18, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: "800", color: "#0f172a", marginBottom: 16 },
  profileCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 14,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#059669",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  name: { fontSize: 20, fontWeight: "800", color: "#0f172a" },
  email: { fontSize: 14, color: "#475569", marginTop: 4 },
  roleBadge: {
    marginTop: 10,
    backgroundColor: "#ecfdf5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleText: { fontSize: 11, fontWeight: "800", color: "#059669" },
  infoCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  infoLabel: { fontSize: 14, color: "#475569" },
  infoValue: { fontSize: 14, fontWeight: "700", color: "#0f172a" },
  divider: { height: 1, backgroundColor: "#e2e8f0" },
  pingBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#059669",
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  pingText: { color: "#059669", fontSize: 14, fontWeight: "700" },
  statusText: { textAlign: "center", fontSize: 12, color: "#475569", marginBottom: 16 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#dc2626",
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  logoutText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  disabled: { opacity: 0.7 },
});
