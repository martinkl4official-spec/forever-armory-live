/** Compact Forever-facing number formatting for Eclipse surfaces. */
export function formatIlvl(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return String(Math.round(value));
}

export function formatLevel(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `L${Math.round(value)}`;
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
