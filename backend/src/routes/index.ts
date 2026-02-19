import type { Express } from "express";
import { registerSpreadsheetRoutes } from "../spreadsheets/spreadsheets.routes.js";

export function registerRoutes(app: Express) {
  registerSpreadsheetRoutes(app);
}
