/**
 * Mirrors the existing Flutter emailForEmployeeId() mapping exactly.
 * Employee IDs are login identifiers; the synthetic email is never displayed.
 */
export function emailForEmployeeId(employeeId: string): string {
  const normalized = employeeId.trim().toLowerCase();
  const bytes = new TextEncoder().encode(normalized);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `e${hex}@indusform.com`;
}
