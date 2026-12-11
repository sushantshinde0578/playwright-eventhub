/** Values the UI offers in its filter dropdowns. */
export const CITIES = ['Mumbai', 'Bangalore', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'] as const;
export type City = (typeof CITIES)[number];

/** Password policy shown on the registration page. */
export const PASSWORD_RULES = [
  'At least 8 characters',
  'One uppercase letter (A–Z)',
  'One number (0–9)',
  'One special character (!@#$%^&*…)',
] as const;
