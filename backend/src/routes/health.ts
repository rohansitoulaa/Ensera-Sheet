import type { Express } from "express";
import { withInstanceOnly } from "@ensera/plugin-backend";

export function registerHealthRoutes(app: Express) {
  app.get(
    "/api/health",
    withInstanceOnly(async (instanceId: string, _req, res) => {
      res.json({ ok: true, instanceId });
    }),
  );
}
