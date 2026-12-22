/** A safe file name that keeps letters from any script. */
export function slugify(value: string, fallback = "workforce"): string {
  const slug = Array.from(
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, ""),
  )
    .slice(0, 48)
    .join("");

  return slug || fallback;
}

/** One file name per item, numbered where two items would otherwise share one. */
export function uniqueSlugs(values: string[]): string[] {
  const taken = new Set<string>();
  return values.map((value) => {
    const base = slugify(value, "domain");
    let slug = base;
    for (let next = 2; taken.has(slug); next += 1) slug = `${base}-${next}`;
    taken.add(slug);
    return slug;
  });
}

export function titleCase(value: string): string {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
