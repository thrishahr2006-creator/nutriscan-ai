import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { loginUser, registerUser } from "../services/api";
import { UserProfile } from "../types";
import { useToast } from "../components/ToastProvider";
import { FieldErrors, validateLoginForm, validateRegisterForm } from "../utils/validation";

interface AuthScreenProps {
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const switchMode = (next: "login" | "register") => {
    setMode(next);
    setErrors({});
    setServerError(null);
  };

  const handleSubmit = async () => {
    setServerError(null);
    const nextErrors =
      mode === "login"
        ? validateLoginForm(email, password)
        : validateRegisterForm(name, email, password, confirmPassword);

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.showError("Please fix the highlighted form errors.");
      return;
    }

    setLoading(true);
    try {
      const result =
        mode === "login"
          ? await loginUser(email.trim(), password)
          : await registerUser(name.trim(), email.trim(), password, confirmPassword);
      onAuthenticated(result.user);
    } catch (err: any) {
      const msg = err?.message || "Authentication failed.";
      setServerError(msg);
      toast.showError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <Image
            source={require("../../assets/icon.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <Text style={styles.appTitle}>NutriDecode</Text>
          <Text style={styles.appSub}>AI Food Label, Allergen & Drug–Food Checker</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, mode === "login" && styles.tabActive]}
              onPress={() => switchMode("login")}
              disabled={loading}
            >
              <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>
                Log In
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, mode === "register" && styles.tabActive]}
              onPress={() => switchMode("register")}
              disabled={loading}
            >
              <Text style={[styles.tabText, mode === "register" && styles.tabTextActive]}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>

          {serverError ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#b91c1c" />
              <Text style={styles.errorBannerText}>{serverError}</Text>
            </View>
          ) : null}

          {mode === "register" ? (
            <View style={styles.field}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                placeholder="Enter your full name"
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  setErrors((e) => ({ ...e, name: undefined }));
                }}
                editable={!loading}
              />
              {errors.name ? <Text style={styles.fieldError}>{errors.name}</Text> : null}
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, errors.email && styles.inputError]}
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setErrors((e) => ({ ...e, email: undefined }));
              }}
              editable={!loading}
            />
            {errors.email ? <Text style={styles.fieldError}>{errors.email}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={[styles.passwordRow, errors.password && styles.inputError]}>
              <TextInput
                style={styles.passwordInput}
                placeholder={mode === "register" ? "Min 6 characters" : "Enter password"}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  setErrors((e) => ({ ...e, password: undefined }));
                }}
                editable={!loading}
              />
              <TouchableOpacity onPress={() => setShowPassword((s) => !s)} style={styles.eyeBtn}>
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color="#64748b"
                />
              </TouchableOpacity>
            </View>
            {errors.password ? <Text style={styles.fieldError}>{errors.password}</Text> : null}
          </View>

          {mode === "register" ? (
            <View style={styles.field}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={[styles.input, errors.confirmPassword && styles.inputError]}
                placeholder="Re-enter password"
                secureTextEntry={!showPassword}
                value={confirmPassword}
                onChangeText={(t) => {
                  setConfirmPassword(t);
                  setErrors((e) => ({ ...e, confirmPassword: undefined }));
                }}
                editable={!loading}
              />
              {errors.confirmPassword ? (
                <Text style={styles.fieldError}>{errors.confirmPassword}</Text>
              ) : null}
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <View style={styles.btnLoadRow}>
                <ActivityIndicator size="small" color="#ffffff" />
                <Text style={styles.submitText}>
                  {mode === "login" ? "Logging in..." : "Creating account..."}
                </Text>
              </View>
            ) : (
              <Text style={styles.submitText}>
                {mode === "login" ? "Log In" : "Create Account"}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.disclaimer}>
          Informational food-label helper only. Not medical advice or a substitute for clinical guidance.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#f1f5f9" },
  container: { flexGrow: 1, justifyContent: "center", padding: 20 },
  brand: { alignItems: "center", marginBottom: 24 },
  logoImage: { width: 82, height: 82, borderRadius: 20, marginBottom: 12 },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#059669",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  appTitle: { fontSize: 28, fontWeight: "800", color: "#0f172a" },
  appSub: { fontSize: 13, color: "#475569", marginTop: 4, textAlign: "center" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    padding: 4,
    marginBottom: 18,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: "center" },
  tabActive: { backgroundColor: "#ffffff", elevation: 1 },
  tabText: { fontSize: 14, fontWeight: "600", color: "#64748b" },
  tabTextActive: { color: "#059669" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 10,
    borderRadius: 10,
    marginBottom: 14,
    gap: 8,
  },
  errorBannerText: { flex: 1, color: "#b91c1c", fontSize: 13 },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: "600", color: "#334155", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: "#0f172a",
    backgroundColor: "#f8fafc",
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    backgroundColor: "#f8fafc",
  },
  passwordInput: { flex: 1, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, color: "#0f172a" },
  eyeBtn: { paddingHorizontal: 12 },
  inputError: { borderColor: "#dc2626" },
  fieldError: { color: "#dc2626", fontSize: 12, marginTop: 4 },
  submitBtn: {
    backgroundColor: "#059669",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  submitDisabled: { opacity: 0.7 },
  btnLoadRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  submitText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  disclaimer: {
    textAlign: "center",
    fontSize: 11,
    color: "#64748b",
    marginTop: 18,
    paddingHorizontal: 16,
  },
});
