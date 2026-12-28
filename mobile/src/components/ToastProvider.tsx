import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type ToastType = "success" | "error" | "info";

interface ToastState {
  visible: boolean;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
  showInfo: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showSuccess: () => {},
  showError: () => {},
  showInfo: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>({
    visible: false,
    type: "info",
    message: "",
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;

  const hide = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    });
  }, [opacity]);

  const show = useCallback(
    (type: ToastType, message: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ visible: true, type, message });
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      timerRef.current = setTimeout(hide, 3500);
    },
    [hide, opacity]
  );

  const showSuccess = useCallback((msg: string) => show("success", msg), [show]);
  const showError = useCallback((msg: string) => show("error", msg), [show]);
  const showInfo = useCallback((msg: string) => show("info", msg), [show]);

  const bg =
    toast.type === "success"
      ? "#059669"
      : toast.type === "error"
      ? "#dc2626"
      : "#2563eb";
  const iconName =
    toast.type === "success"
      ? "checkmark-circle"
      : toast.type === "error"
      ? "alert-circle"
      : "information-circle";

  return (
    <ToastContext.Provider value={{ showSuccess, showError, showInfo }}>
      <View style={styles.root}>
        {children}
        {toast.visible ? (
          <Animated.View style={[styles.wrap, { opacity }]} pointerEvents="box-none">
            <TouchableOpacity
              activeOpacity={0.92}
              onPress={hide}
              style={[styles.banner, { backgroundColor: bg }]}
            >
              <Ionicons name={iconName} size={20} color="#ffffff" />
              <Text style={styles.text} numberOfLines={3}>
                {toast.message}
              </Text>
              <Ionicons name="close" size={18} color="rgba(255,255,255,0.85)" />
            </TouchableOpacity>
          </Animated.View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  wrap: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 14,
    zIndex: 9999,
    alignItems: "center",
  },
  banner: {
    width: "100%",
    maxWidth: 520,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  text: {
    flex: 1,
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
});
