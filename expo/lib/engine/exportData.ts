// Export JSON / CSV : texte pur, sans accès aux fichiers.

export type Row = Record<string, string | number | null | undefined>;

function cell(value: Row[string]): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",;\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV avec en-tête ; les colonnes sont celles de `columns`, ou celles de la première ligne. */
export function toCSV(rows: Row[], columns?: string[]): string {
  const cols = columns ?? (rows[0] ? Object.keys(rows[0]) : []);
  const lines = [cols.map(cell).join(",")];
  for (const row of rows) lines.push(cols.map((c) => cell(row[c])).join(","));
  return lines.join("\n") + "\n";
}

export function toJSON(data: unknown): string {
  return JSON.stringify(data, null, 2);
}
