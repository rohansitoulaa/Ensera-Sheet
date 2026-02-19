import type { Request, Response } from "express";
import type { SpreadsheetService } from "./spreadsheet.service.js";
import {
  assertLooksLikeWorkbookSnapshot,
  getWorkbookIdFromSnapshot,
} from "./snapshot.helper.js";

function getString(req: Request, key: string) {
  const v = (req.body as any)?.[key];
  return typeof v === "string" ? v : undefined;
}

function getAny(req: Request, key: string) {
  return (req.body as any)?.[key];
}

export class SpreadsheetController {
  constructor(private readonly service: SpreadsheetService) {}

  /**
   * Legacy create (creates new row always)
   */
  create = async (instanceId: string, req: Request, res: Response) => {
    try {
      console.log("[SpreadsheetController] create request received", {
        instanceId,
      });

      const snapshot = getAny(req, "snapshot");
      const name = getString(req, "name");

      assertLooksLikeWorkbookSnapshot(snapshot);
      const workbookId = getWorkbookIdFromSnapshot(snapshot);

      const created = await this.service.create(instanceId, workbookId, {
        name,
        snapshot,
      });

      res.json({ ok: true, data: created });
    } catch (e: any) {
      console.error("[SpreadsheetController] create failed", e);
      res.status(400).json({ ok: false, error: e?.message ?? "Bad Request" });
    }
  };

  get = async (instanceId: string, req: Request, res: Response) => {
    const id = req.params.id;
    const row = await this.service.get(instanceId, id);

    if (!row) return res.status(404).json({ ok: false, error: "Not found" });
    res.json({ ok: true, data: row });
  };

  getByWorkbookId = async (instanceId: string, req: Request, res: Response) => {
    const workbookId = req.params.workbookId;
    const row = await this.service.getByWorkbookId(instanceId, workbookId);

    if (!row) return res.status(404).json({ ok: false, error: "Not found" });
    res.json({ ok: true, data: row });
  };

  /**
   * ✅ The fix: UPSERT by workbookId (NO duplicates)
   * Use this for autosave.
   */
  upsertByWorkbookId = async (
    instanceId: string,
    req: Request,
    res: Response,
  ) => {
    try {
      const workbookId = req.params.workbookId;

      const snapshot = getAny(req, "snapshot");
      const name = getString(req, "name");

      assertLooksLikeWorkbookSnapshot(snapshot);

      // sanity: ensure URL workbookId matches snapshot.id
      const snapWorkbookId = getWorkbookIdFromSnapshot(snapshot);
      if (snapWorkbookId !== workbookId) {
        return res.status(400).json({
          ok: false,
          error: `workbookId mismatch: url=${workbookId} snapshot.id=${snapWorkbookId}`,
        });
      }

      const row = await this.service.upsertByWorkbookId(
        instanceId,
        workbookId,
        {
          name,
          snapshot,
        },
      );

      res.json({ ok: true, data: row });
    } catch (e: any) {
      console.error("[SpreadsheetController] upsertByWorkbookId failed", e);
      res.status(400).json({ ok: false, error: e?.message ?? "Bad Request" });
    }
  };

  update = async (instanceId: string, req: Request, res: Response) => {
    try {
      const id = req.params.id;

      const snapshot = getAny(req, "snapshot");
      const name = getString(req, "name");

      assertLooksLikeWorkbookSnapshot(snapshot);

      const updated = await this.service.update(instanceId, id, {
        name,
        snapshot,
      });

      if (!updated)
        return res.status(404).json({ ok: false, error: "Not found" });

      res.json({ ok: true, data: updated });
    } catch (e: any) {
      console.error("[SpreadsheetController] update failed", e);
      res.status(400).json({ ok: false, error: e?.message ?? "Bad Request" });
    }
  };

  list = async (instanceId: string, req: Request, res: Response) => {
    const limitRaw = req.query.limit;
    const limit =
      typeof limitRaw === "string"
        ? Math.min(Math.max(parseInt(limitRaw, 10) || 50, 1), 200)
        : 50;

    const rows = await this.service.list(instanceId, limit);
    res.json({ ok: true, data: rows });
  };
  getByInstanceId = async (instanceId: string, req: Request, res: Response) => {
    const row = await this.service.getByInstanceId(instanceId);
    if (!row) return res.status(404).json({ ok: false, error: "Not found" });
    res.json({ ok: true, data: row });
  };

  upsertByInstanceId = async (
    instanceId: string,
    req: Request,
    res: Response,
  ) => {
    try {
      const snapshot = getAny(req, "snapshot");
      const name = getString(req, "name");

      assertLooksLikeWorkbookSnapshot(snapshot);

      const row = await this.service.upsertByInstanceId(instanceId, {
        name,
        snapshot,
      });

      res.json({ ok: true, data: row });
    } catch (e: any) {
      console.error("[SpreadsheetController] upsertByInstanceId failed", e);
      res.status(400).json({ ok: false, error: e?.message ?? "Bad Request" });
    }
  };
}
