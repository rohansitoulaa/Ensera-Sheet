export type SpreadsheetRow = {
  id: string;
  instance_id: string;
  workbook_id: string;
  name: string;
  snapshot: unknown;
  created_at: string;
  updated_at: string;
};

export type CreateSpreadsheetInput = {
  name?: string;
  snapshot: unknown;
};

export type UpdateSpreadsheetInput = {
  name?: string;
  snapshot: unknown;
};
