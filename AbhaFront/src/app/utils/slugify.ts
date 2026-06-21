/**
 * Converts a plain English string into a URL-safe slug.
 * e.g. "Abha - Green Mountain!" → "abha-green-mountain"
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')   // strip non-word chars (except spaces & dashes)
    .trim()
    .replace(/\s+/g, '-')       // collapse spaces → single dash
    .replace(/-+/g, '-');       // collapse multiple dashes → single dash
}
