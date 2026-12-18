/** Ages: under 16 waits for the parental-consent flow; 16–17 are minors with sharing off. */
export function ageGroup(birthYear: number, now = new Date()): "invalid" | "under16" | "minor" | "adult" {
  const year = now.getUTCFullYear();
  if (!Number.isInteger(birthYear) || birthYear < year - 110 || birthYear > year) return "invalid";
  const age = year - birthYear; // conservative: the player may not have had their birthday yet
  if (age < 16) return "under16";
  if (age < 18) return "minor";
  return "adult";
}
