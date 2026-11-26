/**
 * Utility to reliably resolve product image URLs.
 * - Handles relative paths with or without leading slashes.
 * - Strips redundant "public/" or "/public/" prefixes.
 * - Ensures root-relative "/products/<name>" path so URLs resolve correctly on any sub-route (e.g. /admin/products, /cart, /product/:id).
 * - Leaves external http:// or https:// URLs intact.
 * - Returns a fallback logo if no image path is provided.
 */
export function normalizeProductImage(img) {
  if (!img || typeof img !== "string") {
    return "/phewa-glow-logo.svg";
  }

  const clean = img.trim();
  if (!clean) {
    return "/phewa-glow-logo.svg";
  }

  // Preserve external URLs (e.g. Unsplash, CDN, or cloud storage)
  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }

  // Strip leading public/ or /public/
  let pathOnly = clean.replace(/^\/?public\//i, "");

  // Strip leading slashes
  pathOnly = pathOnly.replace(/^\/+/, "");

  // If already prefixed with products/, prepend leading slash
  if (pathOnly.toLowerCase().startsWith("products/")) {
    return "/" + pathOnly;
  }

  // Otherwise route through /products/
  return `/products/${pathOnly}`;
}

export default normalizeProductImage;
