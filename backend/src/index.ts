import "dotenv/config";
import express from "express";

import {
  pluginAuth,
  pluginErrorHandler,
  forbidClientInstanceId,
} from "@ensera/plugin-backend";

import { registerRoutes } from "./routes/index.js";

const app = express();

/**
 * DEV CORS (bulletproof)
 * Fixes: "x-request-id is not allowed by Access-Control-Allow-Headers"
 * Put this FIRST so preflight never touches auth/other middleware.
 */
app.use((req, res, next) => {
  const origin = req.header("origin");
  if (origin) res.header("Access-Control-Allow-Origin", origin);
  res.header("Vary", "Origin");

  res.header(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  );

  // IMPORTANT: include all headers your SDK sends
  res.header(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, Accept, X-Request-Id, x-request-id, X-Ensera-Plugin, X-Ensera-Instance, X-Ensera-SDK",
  );

  // Only needed if you want JS to read them
  res.header("Access-Control-Expose-Headers", "X-Request-Id, x-request-id");

  // If you ever need cookies:
  // res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: "1mb" }));

// Global guardrail: client must never send instanceId
app.use(forbidClientInstanceId());

// Runtime auth (MANDATORY)
app.use(
  pluginAuth({
    secrets: getPluginJwtSecrets(),
    issuer: process.env.PLUGIN_JWT_ISSUER?.trim() || undefined,
    audience: process.env.PLUGIN_JWT_AUDIENCE?.trim() || undefined,
    clockToleranceSec: 30,
  }),
);

// All routes live here
registerRoutes(app);

// Error handling (ALWAYS LAST)
app.use(pluginErrorHandler());

const port = Number(process.env.PORT ?? process.env.BACKEND_PORT ?? 8003);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`[plugin-backend] listening on :${port}`);
});

function getPluginJwtSecrets(): string[] {
  const multi = (process.env.PLUGIN_JWT_SECRETS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (multi.length) return multi;

  const single = process.env.PLUGIN_JWT_SECRET?.trim();
  if (single) return [single];

  throw new Error(
    "Missing PLUGIN_JWT_SECRET(S). Set PLUGIN_JWT_SECRET or PLUGIN_JWT_SECRETS (comma-separated).",
  );
}
