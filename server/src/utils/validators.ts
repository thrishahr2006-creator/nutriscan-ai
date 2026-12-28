const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister(body: any): string | null {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!name || name.length < 2) return "Name must be at least 2 characters.";
  if (!email || !EMAIL_REGEX.test(email)) return "Please enter a valid email address.";
  if (!password || password.length < 6) return "Password must be at least 6 characters.";
  if (body?.confirmPassword !== undefined && body.confirmPassword !== password) {
    return "Passwords do not match.";
  }
  return null;
}

export function validateLogin(body: any): string | null {
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !EMAIL_REGEX.test(email)) return "Please enter a valid email address.";
  if (!password) return "Password is required.";
  return null;
}

export function validateAllergen(body: any): string | null {
  const allergen = typeof body?.allergen === "string" ? body.allergen.trim() : "";
  if (!allergen) return "Allergen name is required.";
  if (allergen.length < 2) return "Allergen name must be at least 2 characters.";
  if (allergen.length > 60) return "Allergen name is too long (max 60 characters).";
  return null;
}

export function validateMedication(body: any): string | null {
  const drugName = typeof body?.drugName === "string" ? body.drugName.trim() : "";
  const dosageNotes = typeof body?.dosageNotes === "string" ? body.dosageNotes.trim() : "";

  if (!drugName) return "Medication name is required.";
  if (drugName.length < 2) return "Medication name must be at least 2 characters.";
  if (drugName.length > 80) return "Medication name is too long (max 80 characters).";
  if (dosageNotes.length > 120) return "Dosage notes are too long (max 120 characters).";
  return null;
}
