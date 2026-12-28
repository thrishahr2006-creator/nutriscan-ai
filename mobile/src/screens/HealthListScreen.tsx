import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  addAllergen,
  addMedication,
  deleteAllergen,
  deleteMedication,
  updateAllergen,
  updateMedication,
} from "../services/api";
import { Medication, UserProfile } from "../types";
import { validateAllergenInput, validateMedicationInput } from "../utils/validation";
import { useToast } from "../components/ToastProvider";

interface HealthListScreenProps {
  user: UserProfile;
  onUserUpdated: (patch: Partial<UserProfile>) => void;
}

export function HealthListScreen({ user, onUserUpdated }: HealthListScreenProps) {
  const [section, setSection] = useState<"allergens" | "medications">("allergens");
  const toast = useToast();

  // Allergens state
  const [allergenInput, setAllergenInput] = useState("");
  const [editingAllergenIdx, setEditingAllergenIdx] = useState<number | null>(null);
  const [allergenError, setAllergenError] = useState<string | null>(null);
  const [savingAllergen, setSavingAllergen] = useState(false);
  const [deletingAllergenIdx, setDeletingAllergenIdx] = useState<number | null>(null);

  // Medications state
  const [drugName, setDrugName] = useState("");
  const [dosageNotes, setDosageNotes] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [editingMedId, setEditingMedId] = useState<string | null>(null);
  const [medError, setMedError] = useState<string | null>(null);
  const [savingMed, setSavingMed] = useState(false);
  const [deletingMedId, setDeletingMedId] = useState<string | null>(null);

  const showAlert = (title: string, msg: string) => {
    if (Platform.OS === "web") window.alert(`${title}: ${msg}`);
    else Alert.alert(title, msg);
  };

  // Allergen handlers
  const handleSaveAllergen = async () => {
    const err = validateAllergenInput(allergenInput);
    if (err) {
      setAllergenError(err);
      return;
    }
    setAllergenError(null);
    setSavingAllergen(true);
    try {
      const updated =
        editingAllergenIdx !== null
          ? await updateAllergen(editingAllergenIdx, allergenInput.trim())
          : await addAllergen(allergenInput.trim());
      onUserUpdated({ allergens: updated });
      toast.showSuccess(editingAllergenIdx !== null ? "Allergen updated." : "Allergen added.");
      setAllergenInput("");
      setEditingAllergenIdx(null);
    } catch (e: any) {
      const msg = e?.message || "Could not save allergen.";
      setAllergenError(msg);
      toast.showError(msg);
    } finally {
      setSavingAllergen(false);
    }
  };

  const handleEditAllergen = (idx: number, value: string) => {
    setAllergenInput(value);
    setEditingAllergenIdx(idx);
    setAllergenError(null);
  };

  const handleDeleteAllergen = async (idx: number, value: string) => {
    const run = async () => {
      setDeletingAllergenIdx(idx);
      setAllergenError(null);
      try {
        const updated = await deleteAllergen(idx);
        onUserUpdated({ allergens: updated });
        toast.showSuccess(`Removed "${value}" from allergens.`);
        if (editingAllergenIdx === idx) {
          setEditingAllergenIdx(null);
          setAllergenInput("");
        }
      } catch (e: any) {
        toast.showError(e?.message || "Could not delete allergen.");
      } finally {
        setDeletingAllergenIdx(null);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(`Remove allergen "${value}"?`)) await run();
    } else {
      Alert.alert("Remove Allergen", `Delete "${value}" from your list?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: run },
      ]);
    }
  };

  // Medication handlers
  const handleSaveMedication = async () => {
    const fieldErrs = validateMedicationInput(drugName, dosageNotes);
    const firstErr = fieldErrs.drugName || fieldErrs.dosageNotes || null;
    if (firstErr) {
      setMedError(firstErr);
      return;
    }
    setMedError(null);
    setSavingMed(true);
    try {
      const payload = {
        drugName: drugName.trim(),
        dosageNotes: dosageNotes.trim(),
        isActive,
      };
      const updated = editingMedId
        ? await updateMedication(editingMedId, payload)
        : await addMedication(payload);
      onUserUpdated({ activeMedications: updated });
      toast.showSuccess(editingMedId ? "Medication updated." : "Medication added.");
      setDrugName("");
      setDosageNotes("");
      setIsActive(true);
      setEditingMedId(null);
    } catch (e: any) {
      const msg = e?.message || "Could not save medication.";
      setMedError(msg);
      toast.showError(msg);
    } finally {
      setSavingMed(false);
    }
  };

  const handleEditMedication = (med: Medication) => {
    setDrugName(med.drugName);
    setDosageNotes(med.dosageNotes || "");
    setIsActive(med.isActive !== false);
    setEditingMedId(med._id);
    setMedError(null);
  };

  const handleDeleteMedication = async (med: Medication) => {
    const run = async () => {
      setDeletingMedId(med._id);
      setMedError(null);
      try {
        const updated = await deleteMedication(med._id);
        onUserUpdated({ activeMedications: updated });
        toast.showSuccess(`Removed "${med.drugName}" from medications.`);
        if (editingMedId === med._id) {
          setEditingMedId(null);
          setDrugName("");
          setDosageNotes("");
          setIsActive(true);
        }
      } catch (e: any) {
        toast.showError(e?.message || "Could not delete medication.");
      } finally {
        setDeletingMedId(null);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(`Remove medication "${med.drugName}"?`)) await run();
    } else {
      Alert.alert("Remove Medication", `Delete "${med.drugName}" from your list?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: run },
      ]);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Allergies & Medications</Text>
      <Text style={styles.subtitle}>
        Every food label scan is checked automatically against both lists.
      </Text>

      <View style={styles.switcher}>
        <TouchableOpacity
          style={[styles.switchTab, section === "allergens" && styles.switchTabActive]}
          onPress={() => setSection("allergens")}
        >
          <Text style={[styles.switchText, section === "allergens" && styles.switchTextActive]}>
            Allergens ({user.allergens.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switchTab, section === "medications" && styles.switchTabActive]}
          onPress={() => setSection("medications")}
        >
          <Text style={[styles.switchText, section === "medications" && styles.switchTextActive]}>
            Medications ({user.activeMedications.length})
          </Text>
        </TouchableOpacity>
      </View>

      {section === "allergens" ? (
        <View>
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {editingAllergenIdx !== null ? "Edit Allergen" : "Add Allergen"}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Peanuts, Milk, Gluten, Soy"
              value={allergenInput}
              onChangeText={(t) => {
                setAllergenInput(t);
                setAllergenError(null);
              }}
              editable={!savingAllergen}
            />
            {allergenError ? <Text style={styles.errorText}>{allergenError}</Text> : null}
            <View style={styles.formBtnRow}>
              <TouchableOpacity
                style={[styles.primaryBtn, savingAllergen && styles.disabled]}
                onPress={handleSaveAllergen}
                disabled={savingAllergen}
              >
                {savingAllergen ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {editingAllergenIdx !== null ? "Save Update" : "Add Allergen"}
                  </Text>
                )}
              </TouchableOpacity>
              {editingAllergenIdx !== null ? (
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => {
                    setEditingAllergenIdx(null);
                    setAllergenInput("");
                    setAllergenError(null);
                  }}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {user.allergens.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No allergens added yet.</Text>
            </View>
          ) : (
            user.allergens.map((item, idx) => (
              <View key={`${item}-${idx}`} style={styles.listRow}>
                <View style={styles.rowInfo}>
                  <Ionicons name="warning-outline" size={18} color="#dc2626" />
                  <Text style={styles.rowTitle}>{item}</Text>
                </View>
                <View style={styles.rowActions}>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => handleEditAllergen(idx, item)}
                    disabled={deletingAllergenIdx === idx}
                  >
                    <Ionicons name="create-outline" size={18} color="#0284c7" />
                    <Text style={styles.editText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => handleDeleteAllergen(idx, item)}
                    disabled={deletingAllergenIdx === idx}
                  >
                    {deletingAllergenIdx === idx ? (
                      <ActivityIndicator size="small" color="#dc2626" />
                    ) : (
                      <>
                        <Ionicons name="trash-outline" size={18} color="#dc2626" />
                        <Text style={styles.delText}>Delete</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      ) : (
        <View>
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {editingMedId ? "Edit Medication" : "Add Active Medication"}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Metformin, Warfarin, Atorvastatin"
              value={drugName}
              onChangeText={(t) => {
                setDrugName(t);
                setMedError(null);
              }}
              editable={!savingMed}
            />
            <TextInput
              style={[styles.input, { marginTop: 10 }]}
              placeholder="Dosage notes (optional, e.g., 500mg after dinner)"
              value={dosageNotes}
              onChangeText={setDosageNotes}
              editable={!savingMed}
            />
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Currently active</Text>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: "#cbd5e1", true: "#6ee7b7" }}
                thumbColor={isActive ? "#059669" : "#f8fafc"}
              />
            </View>
            {medError ? <Text style={styles.errorText}>{medError}</Text> : null}
            <View style={styles.formBtnRow}>
              <TouchableOpacity
                style={[styles.primaryBtn, savingMed && styles.disabled]}
                onPress={handleSaveMedication}
                disabled={savingMed}
              >
                {savingMed ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {editingMedId ? "Save Update" : "Add Medication"}
                  </Text>
                )}
              </TouchableOpacity>
              {editingMedId ? (
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => {
                    setEditingMedId(null);
                    setDrugName("");
                    setDosageNotes("");
                    setIsActive(true);
                    setMedError(null);
                  }}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {user.activeMedications.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No medications added yet.</Text>
            </View>
          ) : (
            user.activeMedications.map((med) => (
              <View key={med._id} style={styles.listRow}>
                <View style={styles.medInfo}>
                  <View style={styles.rowInfo}>
                    <Ionicons
                      name="medkit-outline"
                      size={18}
                      color={med.isActive ? "#059669" : "#94a3b8"}
                    />
                    <Text style={styles.rowTitle}>{med.drugName}</Text>
                    {!med.isActive ? <Text style={styles.inactiveBadge}>Paused</Text> : null}
                  </View>
                  {med.dosageNotes ? (
                    <Text style={styles.dosageText}>{med.dosageNotes}</Text>
                  ) : null}
                </View>
                <View style={styles.rowActions}>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => handleEditMedication(med)}
                    disabled={deletingMedId === med._id}
                  >
                    <Ionicons name="create-outline" size={18} color="#0284c7" />
                    <Text style={styles.editText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => handleDeleteMedication(med)}
                    disabled={deletingMedId === med._id}
                  >
                    {deletingMedId === med._id ? (
                      <ActivityIndicator size="small" color="#dc2626" />
                    ) : (
                      <>
                        <Ionicons name="trash-outline" size={18} color="#dc2626" />
                        <Text style={styles.delText}>Delete</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f1f5f9" },
  content: { padding: 18, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: "800", color: "#0f172a" },
  subtitle: { fontSize: 13, color: "#475569", marginTop: 4, marginBottom: 14 },
  switcher: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  switchTab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: "center" },
  switchTabActive: { backgroundColor: "#ffffff" },
  switchText: { fontSize: 13, fontWeight: "600", color: "#475569" },
  switchTextActive: { color: "#059669", fontWeight: "700" },
  formCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  formTitle: { fontSize: 15, fontWeight: "700", color: "#0f172a", marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: "#f8fafc",
    color: "#0f172a",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  switchLabel: { fontSize: 13, fontWeight: "600", color: "#334155" },
  errorText: { color: "#dc2626", fontSize: 12, marginTop: 6 },
  formBtnRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  primaryBtn: {
    flex: 1,
    backgroundColor: "#059669",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  primaryBtnText: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    justifyContent: "center",
  },
  cancelText: { color: "#475569", fontSize: 14, fontWeight: "600" },
  disabled: { opacity: 0.7 },
  emptyCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  emptyText: { fontSize: 13, color: "#64748b" },
  listRow: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  medInfo: { flex: 1 },
  rowInfo: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  rowTitle: { fontSize: 15, fontWeight: "700", color: "#0f172a" },
  dosageText: { fontSize: 12, color: "#64748b", marginTop: 3, marginLeft: 26 },
  inactiveBadge: {
    fontSize: 10,
    color: "#64748b",
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rowActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBtn: { flexDirection: "row", alignItems: "center", gap: 3, padding: 4 },
  editText: { fontSize: 12, color: "#0284c7", fontWeight: "600" },
  delText: { fontSize: 12, color: "#dc2626", fontWeight: "600" },
});
