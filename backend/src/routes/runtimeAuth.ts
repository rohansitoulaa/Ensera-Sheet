export function getPluginJwtSecrets(): string[] {
  const multi =
    process.env.PLUGIN_JWT_SECRETS?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? [];

  if (multi.length) return multi;

  const single = process.env.PLUGIN_JWT_SECRET?.trim();
  if (single) return [single];

  throw new Error(
    "Missing PLUGIN_JWT_SECRET(S). Set PLUGIN_JWT_SECRET or PLUGIN_JWT_SECRETS (comma-separated).",
  );
}
