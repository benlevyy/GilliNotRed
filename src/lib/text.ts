export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Split pasted label text ("Aqua, Glycerin, Parfum (Fragrance)…") into ingredients. */
export function splitIngredients(text: string): string[] {
  return text
    .replace(/^\s*ingredients?\s*:/i, '')
    .split(/[,;\n•·]+/)
    .map((s) => s.replace(/\s+/g, ' ').replace(/\.$/, '').trim())
    .filter(Boolean);
}

export function splitList(text: string): string[] {
  return text
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}
