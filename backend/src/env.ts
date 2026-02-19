function parseSecrets(): string[] {
  // Preferred: comma-separated list for rotation
  const multi = process.env.PLUGIN_JWT_SECRETS;
  if (multi && multi.trim()) {
    return multi
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Back-compat: single secret
  const single = process.env.PLUGIN_JWT_SECRET;
  if (single && single.trim()) return [single.trim()];

  return [];
}

export function getBackendEnv() {
  const port = Number(process.env.PORT ?? process.env.BACKEND_PORT ?? 8001);

  const secrets = parseSecrets();
  if (secrets.length === 0) {
    // In local dev, ens dev should inject this. If not, error is explicit.
    throw new Error(
      "Missing PLUGIN_JWT_SECRET(S). Set PLUGIN_JWT_SECRET or PLUGIN_JWT_SECRETS (comma-separated).",
    );
  }

  // Optional: if you want strict enforcement in templates
  const featureSlug = process.env.FEATURE_SLUG?.trim() || undefined;

  // Optional: issuer/audience checks (set by Core later if you want)
  const issuer = process.env.PLUGIN_JWT_ISSUER?.trim() || undefined;
  const audience = process.env.PLUGIN_JWT_AUDIENCE?.trim() || undefined;

  return { port, secrets, featureSlug, issuer, audience };
}
