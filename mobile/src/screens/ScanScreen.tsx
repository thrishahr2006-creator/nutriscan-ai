import React, { useState } from "react";
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { analyzeLabel } from "../services/api";
import { ScanRecord } from "../types";
import { LoadingOverlay } from "../components/LoadingComponents";
import { XRayImage } from "../components/XRayImage";
import { useToast } from "../components/ToastProvider";

interface ScanScreenProps {
  onScanSaved: () => void;
}

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ch", label: "Chinese" },
  { code: "japan", label: "Japanese" },
  { code: "korean", label: "Korean" },
];

export function ScanScreen({ onScanSaved }: ScanScreenProps) {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [fileName, setFileName] = useState<string>("label.jpg");
  const [productName, setProductName] = useState("");
  const [lang, setLang] = useState("en");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const showAlert = (title: string, msg: string) => {
    if (Platform.OS === "web") window.alert(`${title}: ${msg}`);
    else Alert.alert(title, msg);
  };

  const pickImage = async (fromCamera: boolean) => {
    setError(null);
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          showAlert("Permission needed", "Camera permission is required to scan labels.");
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          showAlert("Permission needed", "Gallery permission is required to pick label photos.");
          return;
        }
      }

      const pickerRes = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });

      if (!pickerRes.canceled && pickerRes.assets?.length > 0) {
        const asset = pickerRes.assets[0];
        setImageUri(asset.uri);
        setMimeType(asset.mimeType || "image/jpeg");
        setFileName(asset.fileName || "label.jpg");
        setResult(null);
      }
    } catch (e: any) {
      setError(e?.message || "Could not open image picker.");
    }
  };

  const handleAnalyze = async () => {
    if (!imageUri) {
      setError("Please capture or upload an ingredient label photo first.");
      toast.showError("Upload or capture a food label photo first.");
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const scan = await analyzeLabel({
        uri: imageUri,
        productName: productName.trim() || "Untitled Product",
        lang,
        mimeType,
        fileName,
      });
      setResult(scan);
      onScanSaved();
      toast.showSuccess(`Scan complete! Saved "${scan.productName}" to history.`);
    } catch (e: any) {
      const msg = e?.message || "Failed to analyze label.";
      setError(msg);
      toast.showError(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <LoadingOverlay
        visible={analyzing}
        title="Analyzing Food Label..."
        subtitle="Reading ingredients with OCR and checking your allergens & active medications."
      />

      <Text style={styles.title}>Scan Food Label</Text>
      <Text style={styles.subtitle}>
        Upload a clear photo of the back-label ingredients list—no barcode needed.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Product name (optional, for recipe-change tracking)"
        value={productName}
        onChangeText={setProductName}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.langRow}>
        {LANGUAGES.map((l) => (
          <TouchableOpacity
            key={l.code}
            style={[styles.langChip, lang === l.code && styles.langChipActive]}
            onPress={() => setLang(l.code)}
          >
            <Text style={[styles.langText, lang === l.code && styles.langTextActive]}>
              {l.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.pickRow}>
        <TouchableOpacity style={styles.pickBtn} onPress={() => pickImage(true)}>
          <Ionicons name="camera-outline" size={20} color="#059669" />
          <Text style={styles.pickText}>Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickBtn} onPress={() => pickImage(false)}>
          <Ionicons name="images-outline" size={20} color="#059669" />
          <Text style={styles.pickText}>Upload Photo</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={18} color="#b91c1c" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {imageUri && !result ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: imageUri }} style={styles.previewImg} resizeMode="contain" />
        </View>
      ) : null}

      {imageUri && result ? (
        <View style={{ marginBottom: 14 }}>
          <Text style={styles.sectionTitle}>Ingredient X-Ray</Text>
          <XRayImage uri={imageUri} ingredients={result.detectedIngredients} />
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.analyzeBtn, (!imageUri || analyzing) && styles.disabled]}
        onPress={handleAnalyze}
        disabled={!imageUri || analyzing}
      >
        <Ionicons name="sparkles-outline" size={20} color="#ffffff" />
        <Text style={styles.analyzeText}>
          {result ? "Re-Analyze Label" : "Analyze Ingredients & Check Clashes"}
        </Text>
      </TouchableOpacity>

      {result ? (
        <View style={{ marginTop: 18 }}>
          <View
            style={[
              styles.summaryCard,
              result.overallRisk === "high"
                ? styles.summaryHigh
                : result.overallRisk === "moderate"
                ? styles.summaryMod
                : styles.summaryLow,
            ]}
          >
            <Text style={styles.summaryTitle}>
              Overall Risk: {result.overallRisk.toUpperCase()} · NOVA {result.maxNovaLevel || 1}
            </Text>
            <Text style={styles.summarySub}>
              {result.detectedIngredients.length} tokens read · {result.allergenAlerts.length} allergen
              alert(s) · {result.medicationAlerts.length} medication alert(s)
            </Text>
          </View>

          {result.recipeChanges?.hasPreviousScan ? (
            <View style={styles.recipeCard}>
              <Text style={styles.recipeTitle}>Silent Recipe Change Detector</Text>
              <Text style={styles.recipeText}>
                Added: {result.recipeChanges.added.length ? result.recipeChanges.added.join(", ") : "None"}
              </Text>
              <Text style={styles.recipeText}>
                Removed: {result.recipeChanges.removed.length ? result.recipeChanges.removed.join(", ") : "None"}
              </Text>
              <Text style={styles.recipeText}>
                Reordered: {result.recipeChanges.reordered ? "Yes" : "No"}
              </Text>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Allergen Clashes</Text>
          {result.allergenAlerts.length === 0 ? (
            <Text style={styles.okText}>No matches against your saved allergens.</Text>
          ) : (
            result.allergenAlerts.map((a, i) => (
              <View key={i} style={styles.alertHigh}>
                <Text style={styles.alertHeading}>
                  {a.allergen} detected in {a.ingredient}
                </Text>
                <Text style={styles.alertBody}>{a.message}</Text>
              </View>
            ))
          )}

          <Text style={styles.sectionTitle}>Active Medication Clashes</Text>
          {result.medicationAlerts.length === 0 ? (
            <Text style={styles.okText}>No known rule clashes with your active medications.</Text>
          ) : (
            result.medicationAlerts.map((m, i) => (
              <View key={i} style={m.severity === "high" ? styles.alertHigh : styles.alertMod}>
                <Text style={styles.alertHeading}>
                  {m.drugName} + {m.ingredient} ({m.severity.toUpperCase()})
                </Text>
                <Text style={styles.alertBody}>{m.warning}</Text>
                <Text style={styles.sourceRef}>{m.sourceReference}</Text>
              </View>
            ))
          )}

          <Text style={styles.sectionTitle}>Detected Ingredients</Text>
          {result.detectedIngredients.map((ing, idx) => (
            <View key={idx} style={styles.ingCard}>
              <View style={styles.ingHeader}>
                <Text style={styles.ingName}>{ing.canonicalName}</Text>
                <Text
                  style={[
                    styles.statusTag,
                    ing.matchStatus === "matched"
                      ? styles.tagMatched
                      : ing.matchStatus === "needs_review"
                      ? styles.tagReview
                      : styles.tagUnmatched,
                  ]}
                >
                  {ing.matchStatus === "matched"
                    ? `${ing.matchConfidence}%`
                    : ing.matchStatus === "needs_review"
                    ? "Review"
                    : "Raw OCR"}
                </Text>
              </View>
              <Text style={styles.ingMeta}>
                {ing.category}
                {ing.insCode ? ` · ${ing.insCode}` : ""}
                {ing.novaLevel > 0 ? ` · NOVA ${ing.novaLevel}` : ""}
              </Text>
            </View>
          ))}

          <View style={styles.disclaimerBox}>
            <Text style={styles.disclaimerText}>{result.disclaimer}</Text>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f1f5f9" },
  content: { padding: 18, paddingBottom: 36 },
  title: { fontSize: 24, fontWeight: "800", color: "#0f172a" },
  subtitle: { fontSize: 13, color: "#475569", marginTop: 4, marginBottom: 14 },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: "#ffffff",
    color: "#0f172a",
    marginBottom: 10,
  },
  langRow: { marginBottom: 12 },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: "#e2e8f0",
    marginRight: 8,
  },
  langChipActive: { backgroundColor: "#059669" },
  langText: { fontSize: 12, fontWeight: "600", color: "#334155" },
  langTextActive: { color: "#ffffff" },
  pickRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  pickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#059669",
    paddingVertical: 12,
    borderRadius: 12,
  },
  pickText: { color: "#059669", fontSize: 14, fontWeight: "700" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: { flex: 1, color: "#b91c1c", fontSize: 13 },
  previewWrap: {
    backgroundColor: "#0f172a",
    borderRadius: 14,
    overflow: "hidden",
    height: 220,
    marginBottom: 12,
  },
  previewImg: { width: "100%", height: "100%" },
  analyzeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#059669",
    paddingVertical: 14,
    borderRadius: 12,
  },
  analyzeText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  disabled: { opacity: 0.55 },
  summaryCard: { borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1 },
  summaryHigh: { backgroundColor: "#fef2f2", borderColor: "#fecaca" },
  summaryMod: { backgroundColor: "#fffbeb", borderColor: "#fde68a" },
  summaryLow: { backgroundColor: "#ecfdf5", borderColor: "#a7f3d0" },
  summaryTitle: { fontSize: 16, fontWeight: "800", color: "#0f172a" },
  summarySub: { fontSize: 12, color: "#334155", marginTop: 4 },
  recipeCard: {
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  recipeTitle: { fontSize: 14, fontWeight: "700", color: "#1d4ed8", marginBottom: 4 },
  recipeText: { fontSize: 12, color: "#1e3a8a" },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#0f172a", marginTop: 10, marginBottom: 8 },
  okText: { fontSize: 13, color: "#059669", marginBottom: 6 },
  alertHigh: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  alertMod: {
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  alertHeading: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  alertBody: { fontSize: 12, color: "#334155", marginTop: 3 },
  sourceRef: { fontSize: 11, color: "#64748b", marginTop: 4, fontStyle: "italic" },
  ingCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  ingHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  ingName: { flex: 1, fontSize: 14, fontWeight: "700", color: "#0f172a" },
  ingMeta: { fontSize: 12, color: "#64748b", marginTop: 3 },
  statusTag: { fontSize: 11, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  tagMatched: { backgroundColor: "#ecfdf5", color: "#059669" },
  tagReview: { backgroundColor: "#fffbeb", color: "#d97706" },
  tagUnmatched: { backgroundColor: "#e2e8f0", color: "#475569" },
  disclaimerBox: {
    marginTop: 14,
    padding: 12,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  disclaimerText: { fontSize: 11, color: "#475569", lineHeight: 16 },
});
