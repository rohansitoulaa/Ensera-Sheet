import type { PluginCtx } from "@ensera/plugin-frontend";
import { requestJson } from "./http";
import type {
  SpreadsheetDTO,
  CreateSpreadsheetInput,
  UpdateSpreadsheetInput,
} from "./spreadsheets.types";

export async function createSpreadsheet(
  ctx: PluginCtx | undefined,
  input: CreateSpreadsheetInput,
) {
  return requestJson<SpreadsheetDTO>(ctx, "/spreadsheets", {
    method: "POST",
    body: input,
  });
}

export async function getSpreadsheet(ctx: PluginCtx | undefined, id: string) {
  return requestJson<SpreadsheetDTO>(ctx, `/spreadsheets/${id}`, {
    method: "GET",
  });
}

export async function updateSpreadsheet(
  ctx: PluginCtx | undefined,
  id: string,
  input: UpdateSpreadsheetInput,
) {
  return requestJson<SpreadsheetDTO>(ctx, `/spreadsheets/${id}`, {
    method: "PUT",
    body: input,
  });
}

export async function getSpreadsheetByInstance(ctx: PluginCtx | undefined) {
  return requestJson<SpreadsheetDTO>(ctx, "/spreadsheets/instance", {
    method: "GET",
  });
}

export async function upsertSpreadsheetByInstance(
  ctx: PluginCtx | undefined,
  input: UpdateSpreadsheetInput,
) {
  return requestJson<SpreadsheetDTO>(ctx, `/spreadsheets/instance`, {
    method: "PUT",
    body: input,
  });
}
