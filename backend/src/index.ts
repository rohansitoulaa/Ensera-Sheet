import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";

import {
  pluginAuth,
  pluginErrorHandler,
  forbidClientInstanceId,
} from "@ensera/plugin-backend";

import { registerRoutes } from "./routes/index.js";

const app = express();

const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow requests with no origin (server-to-server, curl)
      if (!origin) return cb(null, true);
      if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin '${origin}' not allowed`));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Accept",
      "X-Request-Id",
      "x-request-id",
      "X-Ensera-Plugin",
      "X-Ensera-Instance",
      "X-Ensera-SDK",
    ],
    exposedHeaders: ["X-Request-Id", "x-request-id"],
  }),
);

app.use(express.json({ limit: "5mb" }));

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
