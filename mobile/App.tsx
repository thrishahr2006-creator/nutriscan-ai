import React, { useEffect, useState } from "react";
import { SafeAreaView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { AuthScreen } from "./src/screens/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ScanScreen } from "./src/screens/ScanScreen";
import { HealthListScreen } from "./src/screens/HealthListScreen";
import { AccountScreen } from "./src/screens/AccountScreen";
import { AdminScreen } from "./src/screens/AdminScreen";
import { BottomNavBar } from "./src/components/BottomNavBar";
import { SplashScreenView } from "./src/components/SplashScreenView";
import { ToastProvider, useToast } from "./src/components/ToastProvider";
import { fetchMe } from "./src/services/api";
import { clearToken, getToken } from "./src/services/storage";
import { TabKey, UserProfile } from "./src/types";

function AppContent() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("scan");
  const [booting, setBooting] = useState(true);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const toast = useToast();

  useEffect(() => {
    let mounted = true;
    const restoreSession = async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const me = await fetchMe();
        if (mounted) {
          setUser(me);
          setActiveTab("scan"); // Scan tab active immediately when logged in
        }
      } catch {
        await clearToken();
      } finally {
        setTimeout(() => {
          if (mounted) setBooting(false);
        }, 1400);
      }
    };
    restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  const handleAuthenticated = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    setActiveTab("scan"); // Land directly on Scan section after login/signup
    toast.showSuccess(`Welcome, ${loggedInUser.name.split(" ")[0]}! Ready to scan.`);
  };

  const handleLoggedOut = () => {
    setUser(null);
    setActiveTab("scan");
    toast.showSuccess("Logged out successfully.");
  };

  const handleUserUpdated = (patch: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  if (booting) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: "#064e3b" }]}>
        <StatusBar style="light" />
        <SplashScreenView />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <AuthScreen onAuthenticated={handleAuthenticated} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        {activeTab === "home" ? (
          <HomeScreen
            user={user}
            onNavigate={setActiveTab}
            refreshSignal={refreshSignal}
          />
        ) : activeTab === "scan" ? (
          <ScanScreen onScanSaved={() => setRefreshSignal((n) => n + 1)} />
        ) : activeTab === "health" ? (
          <HealthListScreen user={user} onUserUpdated={handleUserUpdated} />
        ) : activeTab === "admin" && user.role === "admin" ? (
          <AdminScreen />
        ) : (
          <AccountScreen user={user} onLoggedOut={handleLoggedOut} />
        )}
      </View>
      <BottomNavBar activeTab={activeTab} isAdmin={user.role === "admin"} onSelect={setActiveTab} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f1f5f9" },
  content: { flex: 1 },
});

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
