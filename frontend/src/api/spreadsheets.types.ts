export type SpreadsheetDTO = {
  id: string;
  name: string;
  snapshot: any;
  created_at?: string;
  updated_at?: string;
};

export type CreateSpreadsheetInput = {
  name?: string;
  snapshot: any;
};

export type UpdateSpreadsheetInput = {
  name?: string;
  snapshot: any;
};
