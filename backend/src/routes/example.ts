import type { Express } from "express";
import {
  withInstanceOnly,
  forbidClientInstanceId,
  PluginError,
} from "@ensera/plugin-backend";

export function registerExampleRoutes(app: Express) {
  // Enforce: client must never provide instanceId
  app.use(forbidClientInstanceId());

  app.get(
    "/api/example",
    withInstanceOnly(async (instanceId, _req, res) => {
      res.json({ ok: true, instanceId });
    }),
  );

  app.post(
    "/api/example",
    withInstanceOnly(async (instanceId, req, res) => {
      const name =
        typeof (req as any).body?.name === "string"
          ? (req as any).body.name.trim()
          : "";
      if (!name) {
        throw new PluginError({
          status: 422,
          code: "VALIDATION_ERROR",
          message: "name is required",
        });
      }

      // Plugin author uses instanceId in *their* DB however they want
      // db.insert({ instanceId, name }) ...

      res.status(201).json({ ok: true, instanceId, name });
    }),
  );
}
