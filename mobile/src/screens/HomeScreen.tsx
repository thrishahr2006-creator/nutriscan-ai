import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { deleteScan, fetchScans } from "../services/api";
import { ScanRecord, TabKey, UserProfile } from "../types";
import { SkeletonCard } from "../components/LoadingComponents";
import { XRayImage } from "../components/XRayImage";
import { useToast } from "../components/ToastProvider";

interface HomeScreenProps {
  user: UserProfile;
  onNavigate: (tab: TabKey) => void;
  refreshSignal: number;
}

export function HomeScreen({ user, onNavigate, refreshSignal }: HomeScreenProps) {
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await fetchScans();
      setScans(list);
    } catch (err: any) {
      setError(err?.message || "Could not load scan history.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load, refreshSignal]);

  const confirmDelete = (scan: ScanRecord) => {
    const runDelete = async () => {
      setDeletingId(scan._id);
      try {
        await deleteScan(scan._id);
        setScans((prev) => prev.filter((s) => s._id !== scan._id));
        toast.showSuccess(`Deleted scan "${scan.productName}".`);
        if (selectedScan?._id === scan._id) setSelectedScan(null);
      } catch (err: any) {
        toast.showError(err?.message || "Could not delete scan.");
      } finally {
        setDeletingId(null);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(`Delete scan "${scan.productName}"?`)) runDelete();
    } else {
      Alert.alert("Delete Scan", `Remove "${scan.productName}" from history?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: runDelete },
      ]);
    }
  };

  const riskBadgeStyle = (risk: string) => {
    if (risk === "high") return { bg: "#fef2f2", fg: "#dc2626" };
    if (risk === "moderate") return { bg: "#fffbeb", fg: "#d97706" };
    return { bg: "#ecfdf5", fg: "#059669" };
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
    >
      <Text style={styles.greeting}>Hi, {user.name.split(" ")[0]}</Text>
      <Text style={styles.subtitle}>Quick summary of your food safety profile and recent scans.</Text>

      <View style={styles.statsRow}>
        <TouchableOpacity style={styles.statCard} onPress={() => onNavigate("health")}>
          <Text style={styles.statNum}>{user.allergens.length}</Text>
          <Text style={styles.statLabel}>Allergens</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.statCard} onPress={() => onNavigate("health")}>
          <Text style={styles.statNum}>{user.activeMedications.filter((m) => m.isActive).length}</Text>
          <Text style={styles.statLabel}>Active Meds</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.statCard} onPress={() => onNavigate("scan")}>
          <Text style={styles.statNum}>{scans.length}</Text>
          <Text style={styles.statLabel}>Scans</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.ctaBtn} onPress={() => onNavigate("scan")}>
        <Ionicons name="camera-outline" size={20} color="#ffffff" />
        <Text style={styles.ctaText}>Scan a New Food Label</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Recent Scans</Text>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => load(false)}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </>
      ) : scans.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="document-text-outline" size={32} color="#94a3b8" />
          <Text style={styles.emptyTitle}>No scans yet</Text>
          <Text style={styles.emptySub}>Tap "Scan a New Food Label" to check your first product.</Text>
        </View>
      ) : (
        scans.map((scan) => {
          const badge = riskBadgeStyle(scan.overallRisk);
          const totalAlerts = (scan.allergenAlerts?.length || 0) + (scan.medicationAlerts?.length || 0);
          return (
            <TouchableOpacity
              key={scan._id}
              style={styles.scanCard}
              onPress={() => setSelectedScan(scan)}
            >
              <View style={styles.scanHeader}>
                <Text style={styles.scanTitle} numberOfLines={1}>
                  {scan.productName}
                </Text>
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.fg }]}>
                    {scan.overallRisk.toUpperCase()}
                  </Text>
                </View>
              </View>
              <Text style={styles.scanMeta}>
                {scan.detectedIngredients?.length || 0} ingredients · {totalAlerts} clash alert
                {totalAlerts === 1 ? "" : "s"} · NOVA {scan.maxNovaLevel || 1}
              </Text>
              <View style={styles.scanFooter}>
                <Text style={styles.scanDate}>
                  {new Date(scan.createdAt).toLocaleDateString()}
                </Text>
                <TouchableOpacity
                  onPress={() => confirmDelete(scan)}
                  disabled={deletingId === scan._id}
                  style={styles.deleteBtn}
                >
                  {deletingId === scan._id ? (
                    <ActivityIndicator size="small" color="#dc2626" />
                  ) : (
                    <>
                      <Ionicons name="trash-outline" size={16} color="#dc2626" />
                      <Text style={styles.deleteText}>Delete</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })
      )}

      <Modal visible={!!selectedScan} animationType="slide" onRequestClose={() => setSelectedScan(null)}>
        <ScrollView style={styles.modalScreen} contentContainerStyle={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedScan?.productName}</Text>
            <TouchableOpacity onPress={() => setSelectedScan(null)}>
              <Ionicons name="close" size={26} color="#0f172a" />
            </TouchableOpacity>
          </View>

          {selectedScan ? (
            <>
              {selectedScan.imageDataUrl ? (
                <View style={{ marginBottom: 14 }}>
                  <Text style={styles.sectionTitle}>Saved Ingredient X-Ray</Text>
                  <XRayImage uri={selectedScan.imageDataUrl} ingredients={selectedScan.detectedIngredients} />
                </View>
              ) : null}
              <Text style={styles.sectionTitle}>Allergen Alerts ({selectedScan.allergenAlerts.length})</Text>
              {selectedScan.allergenAlerts.length === 0 ? (
                <Text style={styles.okText}>No allergen clashes found.</Text>
              ) : (
                selectedScan.allergenAlerts.map((a, i) => (
                  <View key={i} style={styles.alertCardHigh}>
                    <Text style={styles.alertTitle}>{a.allergen} — {a.ingredient}</Text>
                    <Text style={styles.alertBody}>{a.message}</Text>
                  </View>
                ))
              )}

              <Text style={styles.sectionTitle}>Medication Alerts ({selectedScan.medicationAlerts.length})</Text>
              {selectedScan.medicationAlerts.length === 0 ? (
                <Text style={styles.okText}>No active medication clashes found.</Text>
              ) : (
                selectedScan.medicationAlerts.map((m, i) => (
                  <View key={i} style={styles.alertCardMod}>
                    <Text style={styles.alertTitle}>{m.drugName} + {m.ingredient} ({m.severity.toUpperCase()})</Text>
                    <Text style={styles.alertBody}>{m.warning}</Text>
                  </View>
                ))
              )}

              <Text style={styles.sectionTitle}>
                Ingredients ({selectedScan.detectedIngredients.length})
              </Text>
              {selectedScan.detectedIngredients.map((ing, idx) => (
                <View key={idx} style={styles.ingRow}>
                  <Text style={styles.ingName}>{ing.canonicalName}</Text>
                  <Text style={styles.ingMeta}>
                    {ing.category} · {ing.matchStatus} ({ing.matchConfidence}%)
                  </Text>
                </View>
              ))}

              <Text style={styles.disclaimer}>{selectedScan.disclaimer}</Text>
            </>
          ) : null}
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f1f5f9" },
  content: { padding: 18, paddingBottom: 32 },
  greeting: { fontSize: 24, fontWeight: "800", color: "#0f172a" },
  subtitle: { fontSize: 13, color: "#475569", marginTop: 4, marginBottom: 16 },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  statNum: { fontSize: 22, fontWeight: "800", color: "#059669" },
  statLabel: { fontSize: 12, color: "#475569", marginTop: 2 },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#059669",
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 22,
  },
  ctaText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#0f172a", marginBottom: 10, marginTop: 6 },
  errorBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#fef2f2",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: { color: "#b91c1c", fontSize: 13 },
  retryText: { color: "#059669", fontWeight: "700", fontSize: 13 },
  emptyCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: "#334155", marginTop: 8 },
  emptySub: { fontSize: 13, color: "#64748b", textAlign: "center", marginTop: 4 },
  scanCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  scanHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  scanTitle: { flex: 1, fontSize: 15, fontWeight: "700", color: "#0f172a" },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "800" },
  scanMeta: { fontSize: 12, color: "#475569", marginTop: 6 },
  scanFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  scanDate: { fontSize: 12, color: "#94a3b8" },
  deleteBtn: { flexDirection: "row", alignItems: "center", gap: 4, padding: 4 },
  deleteText: { fontSize: 12, color: "#dc2626", fontWeight: "600" },
  modalScreen: { flex: 1, backgroundColor: "#f8fafc" },
  modalContent: { padding: 20, paddingBottom: 40 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  modalTitle: { fontSize: 20, fontWeight: "800", color: "#0f172a", flex: 1 },
  okText: { fontSize: 13, color: "#059669", marginBottom: 10 },
  alertCardHigh: { backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca", padding: 12, borderRadius: 10, marginBottom: 8 },
  alertCardMod: { backgroundColor: "#fffbeb", borderWidth: 1, borderColor: "#fde68a", padding: 12, borderRadius: 10, marginBottom: 8 },
  alertTitle: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  alertBody: { fontSize: 12, color: "#334155", marginTop: 3 },
  ingRow: { backgroundColor: "#ffffff", padding: 10, borderRadius: 10, marginBottom: 6, borderWidth: 1, borderColor: "#e2e8f0" },
  ingName: { fontSize: 14, fontWeight: "600", color: "#0f172a" },
  ingMeta: { fontSize: 12, color: "#64748b", marginTop: 2 },
  disclaimer: { fontSize: 11, color: "#64748b", marginTop: 18, lineHeight: 16 },
});
