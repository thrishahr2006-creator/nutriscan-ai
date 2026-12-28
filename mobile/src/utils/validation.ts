const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface FieldErrors {
  [key: string]: string | undefined;
}

export function validateLoginForm(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  }
  return errors;
}

export function validateRegisterForm(
  name: string,
  email: string,
  password: string,
  confirmPassword: string
): FieldErrors {
  const errors: FieldErrors = {};
  if (!name.trim()) {
    errors.name = "Full name is required.";
  } else if (name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters.";
  }
  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }
  if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}

export function validateAllergenInput(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Please enter an allergen name.";
  if (trimmed.length < 2) return "Allergen must be at least 2 characters.";
  if (trimmed.length > 60) return "Allergen name is too long (max 60 characters).";
  return null;
}

export function validateMedicationInput(drugName: string, dosageNotes: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!drugName.trim()) {
    errors.drugName = "Medication name is required.";
  } else if (drugName.trim().length < 2) {
    errors.drugName = "Medication name must be at least 2 characters.";
  }
  if (dosageNotes.trim().length > 120) {
    errors.dosageNotes = "Dosage notes are too long (max 120 characters).";
  }
  return errors;
}
