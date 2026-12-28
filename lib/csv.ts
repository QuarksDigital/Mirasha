/**
 * One cell of a CSV file. Excel runs a cell that starts with one of these signs as a formula, and customers type
 * their own names and addresses: an apostrophe in front makes it plain text. Real numbers stay numbers.
 */
export function csvCell(value: unknown): string {
  const s = String(value ?? "");
  const risky = /^\s*[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s);
  return `"${(risky ? `'${s}` : s).replaceAll('"', '""')}"`;
}
