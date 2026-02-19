import type { Express } from "express";
import { withInstanceOnly } from "@ensera/plugin-backend";
import { getPgPool } from "../db/pg.js";
import { SpreadsheetService } from "../spreadsheets/spreadsheet.service.js";
import { SpreadsheetController } from "../spreadsheets/spreadsheet.controller.js";

export function registerSpreadsheetRoutes(app: Express) {
  const pg = getPgPool();
  const service = new SpreadsheetService(pg);
  const controller = new SpreadsheetController(service);

  // Legacy Create
  app.post(
    "/api/spreadsheets",
    withInstanceOnly(async (instanceId: string, req, res) => {
      await controller.create(instanceId, req, res);
    }),
  );

  app.get(
    "/api/spreadsheets/instance",
    withInstanceOnly(async (instanceId: string, req, res) => {
      await controller.getByInstanceId(instanceId, req, res);
    }),
  );

  // ✅ MUST come BEFORE "/api/spreadsheets/:id"
  app.put(
    "/api/spreadsheets/instance",
    withInstanceOnly(async (instanceId: string, req, res) => {
      await controller.upsertByInstanceId(instanceId, req, res);
    }),
  );

  // (Optional) workbook routes
  app.put(
    "/api/spreadsheets/workbook/:workbookId",
    withInstanceOnly(async (instanceId: string, req, res) => {
      await controller.upsertByWorkbookId(instanceId, req, res);
    }),
  );

  app.get(
    "/api/spreadsheets/workbook/:workbookId",
    withInstanceOnly(async (instanceId: string, req, res) => {
      await controller.getByWorkbookId(instanceId, req, res);
    }),
  );

  // ✅ UUID routes come AFTER "instance" and "workbook"
  app.get(
    "/api/spreadsheets/:id",
    withInstanceOnly(async (instanceId: string, req, res) => {
      await controller.get(instanceId, req, res);
    }),
  );

  app.put(
    "/api/spreadsheets/:id",
    withInstanceOnly(async (instanceId: string, req, res) => {
      await controller.update(instanceId, req, res);
    }),
  );

  app.get(
    "/api/spreadsheets",
    withInstanceOnly(async (instanceId: string, req, res) => {
      await controller.list(instanceId, req, res);
    }),
  );
}
