import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  createAdminIngredient,
  createAdminInteraction,
  fetchAdminIngredients,
  fetchAdminInteractions,
  fetchAdminStats,
} from "../services/api";
import { AdminStats, IngredientItem, InteractionRule } from "../types";
import { InlineLoader } from "../components/LoadingComponents";
import { useToast } from "../components/ToastProvider";

export function AdminScreen() {
  const [section, setSection] = useState<"ingredients" | "interactions">("ingredients");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [ingredients, setIngredients] = useState<IngredientItem[]>([]);
  const [interactions, setInteractions] = useState<InteractionRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  // Add ingredient form
  const [canonicalName, setCanonicalName] = useState("");
  const [aliases, setAliases] = useState("");
  const [insCode, setInsCode] = useState("");
  const [category, setCategory] = useState("Additive");
  const [allergenTags, setAllergenTags] = useState("");
  const [novaLevel, setNovaLevel] = useState("4");
  const [riskLevel, setRiskLevel] = useState<"low" | "moderate" | "high">("moderate");
  const [savingIng, setSavingIng] = useState(false);

  // Add interaction form
  const [drugName, setDrugName] = useState("");
  const [ingredientOrTag, setIngredientOrTag] = useState("");
  const [severity, setSeverity] = useState<"low" | "moderate" | "high">("moderate");
  const [warning, setWarning] = useState("");
  const [savingRule, setSavingRule] = useState(false);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [s, ings, rules] = await Promise.all([
        fetchAdminStats(),
        fetchAdminIngredients(),
        fetchAdminInteractions(),
      ]);
      setStats(s);
      setIngredients(ings);
      setInteractions(rules);
    } catch (e: any) {
      setError(e?.message || "Could not load admin dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const handleAddIngredient = async () => {
    if (!canonicalName.trim()) {
      setError("Ingredient canonical name is required.");
      return;
    }
    setSavingIng(true);
    setError(null);
    try {
      const parsedNova = Math.min(4, Math.max(1, Number(novaLevel) || 2));
      const item = await createAdminIngredient({
        canonicalName: canonicalName.trim(),
        aliases: aliases.split(",").map((a) => a.trim()).filter(Boolean),
        insCode: insCode.trim() || null,
        category: category.trim() || "Other",
        novaLevel: parsedNova,
        riskLevel,
        allergenTags: allergenTags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      });
      setIngredients((prev) => [...prev, item].sort((a, b) => a.canonicalName.localeCompare(b.canonicalName)));
      setStats((prev) => (prev ? { ...prev, ingredients: prev.ingredients + 1 } : prev));
      toast.showSuccess(`Ingredient "${item.canonicalName}" added.`);
      setCanonicalName("");
      setAliases("");
      setInsCode("");
      setAllergenTags("");
    } catch (e: any) {
      const msg = e?.message || "Failed to add ingredient.";
      setError(msg);
      toast.showError(msg);
    } finally {
      setSavingIng(false);
    }
  };

  const handleAddRule = async () => {
    if (!drugName.trim() || !ingredientOrTag.trim() || !warning.trim()) {
      setError("Drug name, ingredient/tag, and warning message are required.");
      return;
    }
    setSavingRule(true);
    setError(null);
    try {
      const rule = await createAdminInteraction({
        drugName: drugName.trim().toLowerCase(),
        ingredientOrTag: ingredientOrTag.trim().toLowerCase(),
        severity,
        warning: warning.trim(),
        sourceReference: "OpenFDA Drug Labeling Reference",
      });
      setInteractions((prev) => [...prev, rule]);
      setStats((prev) => (prev ? { ...prev, interactions: prev.interactions + 1 } : prev));
      toast.showSuccess("Drug–food interaction rule added.");
      setDrugName("");
      setIngredientOrTag("");
      setWarning("");
    } catch (e: any) {
      const msg = e?.message || "Failed to add interaction rule.";
      setError(msg);
      toast.showError(msg);
    } finally {
      setSavingRule(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.headerRow}>
        <Ionicons name="shield-checkmark" size={24} color="#059669" />
        <Text style={styles.title}>Admin Console</Text>
      </View>
      <Text style={styles.subtitle}>Manage shared ingredients, INS codes, and drug–food rules.</Text>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {loading ? (
        <InlineLoader label="Loading admin dashboard..." />
      ) : (
        <>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{stats?.users ?? 0}</Text>
              <Text style={styles.statLabel}>Users</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{stats?.scans ?? 0}</Text>
              <Text style={styles.statLabel}>Scans</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{stats?.ingredients ?? 0}</Text>
              <Text style={styles.statLabel}>Ingredients</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{stats?.interactions ?? 0}</Text>
              <Text style={styles.statLabel}>Rules</Text>
            </View>
          </View>

          <View style={styles.switcher}>
            <TouchableOpacity
              style={[styles.switchTab, section === "ingredients" && styles.switchTabActive]}
              onPress={() => setSection("ingredients")}
            >
              <Text style={[styles.switchText, section === "ingredients" && styles.switchTextActive]}>
                Ingredients
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.switchTab, section === "interactions" && styles.switchTabActive]}
              onPress={() => setSection("interactions")}
            >
              <Text style={[styles.switchText, section === "interactions" && styles.switchTextActive]}>
                Drug–Food Rules
              </Text>
            </TouchableOpacity>
          </View>

          {section === "ingredients" ? (
            <View>
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>Add New Ingredient</Text>
                <TextInput style={styles.input} placeholder="Canonical name (required)" value={canonicalName} onChangeText={setCanonicalName} />
                <TextInput style={styles.input} placeholder="Aliases (comma-separated)" value={aliases} onChangeText={setAliases} />
                <TextInput style={styles.input} placeholder="INS/E-code (optional, e.g., INS 621)" value={insCode} onChangeText={setInsCode} />
                <TextInput style={styles.input} placeholder="Category (e.g., Preservative)" value={category} onChangeText={setCategory} />
                <TextInput style={styles.input} placeholder="Allergen tags (comma-separated)" value={allergenTags} onChangeText={setAllergenTags} />
                <TextInput style={styles.input} placeholder="NOVA level (1-4)" keyboardType="number-pad" value={novaLevel} onChangeText={setNovaLevel} />
                <View style={styles.chipRow}>
                  {(["low", "moderate", "high"] as const).map((lvl) => (
                    <TouchableOpacity
                      key={lvl}
                      style={[styles.chip, riskLevel === lvl && styles.chipActive]}
                      onPress={() => setRiskLevel(lvl)}
                    >
                      <Text style={[styles.chipText, riskLevel === lvl && styles.chipTextActive]}>
                        {lvl.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleAddIngredient} disabled={savingIng}>
                  {savingIng ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Save Ingredient</Text>
                  )}
                </TouchableOpacity>
              </View>

              {ingredients.map((item, i) => (
                <View key={item._id || i} style={styles.rowCard}>
                  <Text style={styles.rowTitle}>
                    {item.canonicalName}{item.insCode ? ` (${item.insCode})` : ""}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {item.category} · NOVA {item.novaLevel} · Risk: {item.riskLevel}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View>
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>Add Drug–Food Interaction Rule</Text>
                <TextInput style={styles.input} placeholder="Drug name (e.g., metformin)" value={drugName} onChangeText={setDrugName} />
                <TextInput style={styles.input} placeholder="Ingredient or tag (e.g., sugar)" value={ingredientOrTag} onChangeText={setIngredientOrTag} />
                <TextInput
                  style={[styles.input, { minHeight: 68, textAlignVertical: "top" }]}
                  placeholder="Warning description"
                  multiline
                  value={warning}
                  onChangeText={setWarning}
                />
                <View style={styles.chipRow}>
                  {(["low", "moderate", "high"] as const).map((lvl) => (
                    <TouchableOpacity
                      key={lvl}
                      style={[styles.chip, severity === lvl && styles.chipActive]}
                      onPress={() => setSeverity(lvl)}
                    >
                      <Text style={[styles.chipText, severity === lvl && styles.chipTextActive]}>
                        {lvl.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleAddRule} disabled={savingRule}>
                  {savingRule ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Save Interaction Rule</Text>
                  )}
                </TouchableOpacity>
              </View>

              {interactions.map((rule, i) => (
                <View key={rule._id || i} style={styles.rowCard}>
                  <Text style={styles.rowTitle}>
                    {rule.drugName} + {rule.ingredientOrTag} ({rule.severity.toUpperCase()})
                  </Text>
                  <Text style={styles.rowMeta}>{rule.warning}</Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f1f5f9" },
  content: { padding: 18, paddingBottom: 32 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 24, fontWeight: "800", color: "#0f172a" },
  subtitle: { fontSize: 13, color: "#475569", marginTop: 4, marginBottom: 14 },
  errorBox: { backgroundColor: "#fef2f2", padding: 10, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: "#fecaca" },
  errorText: { color: "#b91c1c", fontSize: 13 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  statCard: { flex: 1, minWidth: "22%", backgroundColor: "#ffffff", borderRadius: 12, paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: "#e2e8f0" },
  statNum: { fontSize: 20, fontWeight: "800", color: "#059669" },
  statLabel: { fontSize: 11, color: "#475569", marginTop: 2 },
  switcher: { flexDirection: "row", backgroundColor: "#e2e8f0", borderRadius: 12, padding: 4, marginBottom: 14 },
  switchTab: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: "center" },
  switchTabActive: { backgroundColor: "#ffffff" },
  switchText: { fontSize: 13, fontWeight: "600", color: "#475569" },
  switchTextActive: { color: "#059669", fontWeight: "700" },
  formCard: { backgroundColor: "#ffffff", borderRadius: 14, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: "#e2e8f0" },
  formTitle: { fontSize: 15, fontWeight: "700", color: "#0f172a", marginBottom: 10 },
  input: { borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, backgroundColor: "#f8fafc", color: "#0f172a", marginBottom: 8 },
  chipRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: "#e2e8f0" },
  chipActive: { backgroundColor: "#059669" },
  chipText: { fontSize: 11, fontWeight: "700", color: "#334155" },
  chipTextActive: { color: "#ffffff" },
  primaryBtn: { backgroundColor: "#059669", paddingVertical: 12, borderRadius: 10, alignItems: "center" },
  primaryBtnText: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
  rowCard: { backgroundColor: "#ffffff", borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: "#e2e8f0" },
  rowTitle: { fontSize: 14, fontWeight: "700", color: "#0f172a" },
  rowMeta: { fontSize: 12, color: "#475569", marginTop: 3 },
});
