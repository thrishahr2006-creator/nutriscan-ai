import { Platform } from "react-native";
import { API_BASE_URL } from "../config";
import { clearToken, getToken, saveToken } from "./storage";
import { AdminStats, IngredientItem, InteractionRule, Medication, ScanRecord, UserProfile } from "../types";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function checkHealth(): Promise<{ status: string; dbState?: string }> {
  return request("/health");
}

export async function registerUser(
  name: string,
  email: string,
  password: string,
  confirmPassword: string
): Promise<{ token: string; user: UserProfile }> {
  const data = await request<{ token: string; user: UserProfile }>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password, confirmPassword }),
  });
  await saveToken(data.token);
  return data;
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ token: string; user: UserProfile }> {
  const data = await request<{ token: string; user: UserProfile }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  await saveToken(data.token);
  return data;
}

export async function logoutUser(): Promise<void> {
  try {
    await request("/auth/logout", { method: "POST" });
  } catch {
    // Still clear local token even if server is temporarily unreachable
  } finally {
    await clearToken();
  }
}

export async function fetchMe(): Promise<UserProfile> {
  const data = await request<{ user: UserProfile }>("/auth/me");
  return data.user;
}

// Allergens CRUD
export async function addAllergen(allergen: string): Promise<string[]> {
  const data = await request<{ allergens: string[] }>("/auth/allergens", {
    method: "POST",
    body: JSON.stringify({ allergen }),
  });
  return data.allergens;
}

export async function updateAllergen(index: number, allergen: string): Promise<string[]> {
  const data = await request<{ allergens: string[] }>(`/auth/allergens/${index}`, {
    method: "PUT",
    body: JSON.stringify({ allergen }),
  });
  return data.allergens;
}

export async function deleteAllergen(index: number): Promise<string[]> {
  const data = await request<{ allergens: string[] }>(`/auth/allergens/${index}`, {
    method: "DELETE",
  });
  return data.allergens;
}

// Active Medications CRUD
export async function addMedication(payload: {
  drugName: string;
  dosageNotes: string;
  isActive: boolean;
}): Promise<Medication[]> {
  const data = await request<{ activeMedications: Medication[] }>("/auth/medications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.activeMedications;
}

export async function updateMedication(
  id: string,
  payload: { drugName: string; dosageNotes: string; isActive: boolean }
): Promise<Medication[]> {
  const data = await request<{ activeMedications: Medication[] }>(`/auth/medications/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return data.activeMedications;
}

export async function deleteMedication(id: string): Promise<Medication[]> {
  const data = await request<{ activeMedications: Medication[] }>(`/auth/medications/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return data.activeMedications;
}

// Scan endpoints
export async function analyzeLabel(params: {
  uri: string;
  productName: string;
  lang: string;
  mimeType?: string;
  fileName?: string;
}): Promise<ScanRecord> {
  const form = new FormData();
  form.append("productName", params.productName || "Untitled Product");
  form.append("lang", params.lang || "en");

  const fileName = params.fileName || "label.jpg";
  const mimeType = params.mimeType || "image/jpeg";

  if (Platform.OS === "web") {
    const blobRes = await fetch(params.uri);
    const blob = await blobRes.blob();
    form.append("image", blob, fileName);
  } else {
    form.append("image", {
      uri: params.uri,
      name: fileName,
      type: mimeType,
    } as any);
  }

  const data = await request<{ scan: ScanRecord }>("/scans/analyze", {
    method: "POST",
    body: form,
  });
  return data.scan;
}

export async function fetchScans(): Promise<ScanRecord[]> {
  const data = await request<{ scans: ScanRecord[] }>("/scans");
  return data.scans;
}

export async function deleteScan(id: string): Promise<void> {
  await request(`/scans/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// Admin endpoints
export async function fetchAdminStats(): Promise<AdminStats> {
  return request<AdminStats>("/admin/stats");
}

export async function fetchAdminIngredients(): Promise<IngredientItem[]> {
  const data = await request<{ ingredients: IngredientItem[] }>("/admin/ingredients");
  return data.ingredients;
}

export async function createAdminIngredient(payload: IngredientItem): Promise<IngredientItem> {
  const data = await request<{ ingredient: IngredientItem }>("/admin/ingredients", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.ingredient;
}

export async function fetchAdminInteractions(): Promise<InteractionRule[]> {
  const data = await request<{ interactions: InteractionRule[] }>("/admin/interactions");
  return data.interactions;
}

export async function createAdminInteraction(payload: InteractionRule): Promise<InteractionRule> {
  const data = await request<{ interaction: InteractionRule }>("/admin/interactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.interaction;
}
