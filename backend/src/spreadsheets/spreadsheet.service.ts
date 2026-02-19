import type { Pool } from "pg";
import type {
  CreateSpreadsheetInput,
  SpreadsheetRow,
  UpdateSpreadsheetInput,
} from "./types.js";

export class SpreadsheetService {
  constructor(private readonly pg: Pool) {}

  /**
   * Legacy create (still OK for manual create button),
   * but it WILL create a new row each time.
   * Prefer upsertByWorkbookId for autosave.
   */
  async create(
    instanceId: string,
    workbookId: string,
    input: CreateSpreadsheetInput,
  ) {
    const name = input.name?.trim() || "Untitled";

    const q = `
      INSERT INTO spreadsheets (instance_id, workbook_id, name, snapshot)
      VALUES ($1, $2, $3, $4::jsonb)
      RETURNING id, instance_id, workbook_id, name, snapshot, created_at, updated_at
    `;

    const r = await this.pg.query<SpreadsheetRow>(q, [
      instanceId,
      workbookId,
      name,
      JSON.stringify(input.snapshot),
    ]);

    console.log("[SpreadsheetService] create finished, row count:", r.rowCount);
    return r.rows[0]!;
  }

  async get(instanceId: string, id: string) {
    const q = `
      SELECT id, instance_id, workbook_id, name, snapshot, created_at, updated_at
      FROM spreadsheets
      WHERE instance_id = $1 AND id = $2
      LIMIT 1
    `;

    const r = await this.pg.query<SpreadsheetRow>(q, [instanceId, id]);
    return r.rows[0] ?? null;
  }

  async getByWorkbookId(instanceId: string, workbookId: string) {
    const q = `
      SELECT id, instance_id, workbook_id, name, snapshot, created_at, updated_at
      FROM spreadsheets
      WHERE instance_id = $1 AND workbook_id = $2
      LIMIT 1
    `;
    const r = await this.pg.query<SpreadsheetRow>(q, [instanceId, workbookId]);
    return r.rows[0] ?? null;
  }

  /**
   * UPSERT guarantees no duplicates when workbook_id unique per instance.
   * Use this for autosave.
   */
  async upsertByWorkbookId(
    instanceId: string,
    workbookId: string,
    input: UpdateSpreadsheetInput,
  ) {
    const name = input.name?.trim() || "Untitled";

    const q = `
      INSERT INTO spreadsheets (instance_id, workbook_id, name, snapshot)
      VALUES ($1, $2, $3, $4::jsonb)
      ON CONFLICT (instance_id, workbook_id)
      DO UPDATE SET
        name = EXCLUDED.name,
        snapshot = EXCLUDED.snapshot,
        updated_at = now()
      RETURNING id, instance_id, workbook_id, name, snapshot, created_at, updated_at
    `;

    const r = await this.pg.query<SpreadsheetRow>(q, [
      instanceId,
      workbookId,
      name,
      JSON.stringify(input.snapshot),
    ]);

    return r.rows[0]!;
  }

  /**
   * Legacy update by DB id (fine once you have the DB id)
   */
  async update(instanceId: string, id: string, input: UpdateSpreadsheetInput) {
    const q = `
      UPDATE spreadsheets
      SET
        name = COALESCE($3, name),
        snapshot = $4::jsonb,
        updated_at = now()
      WHERE instance_id = $1 AND id = $2
      RETURNING id, instance_id, workbook_id, name, snapshot, created_at, updated_at
    `;

    const name = input.name?.trim() || null;

    console.log("[SpreadsheetService] executing update query for id:", id);
    const r = await this.pg.query<SpreadsheetRow>(q, [
      instanceId,
      id,
      name,
      JSON.stringify(input.snapshot),
    ]);
    console.log("[SpreadsheetService] update finished, row count:", r.rowCount);

    return r.rows[0] ?? null;
  }

  async list(instanceId: string, limit = 50) {
    const q = `
      SELECT id, instance_id, workbook_id, name, created_at, updated_at
      FROM spreadsheets
      WHERE instance_id = $1
      ORDER BY updated_at DESC
      LIMIT $2
    `;
    const r = await this.pg.query(q, [instanceId, limit]);
    return r.rows;
  }

  async getByInstanceId(instanceId: string) {
    const q = `
    SELECT id, instance_id, workbook_id, name, snapshot, created_at, updated_at
    FROM spreadsheets
    WHERE instance_id = $1
    LIMIT 1
  `;
    const r = await this.pg.query<SpreadsheetRow>(q, [instanceId]);
    return r.rows[0] ?? null;
  }

  async upsertByInstanceId(instanceId: string, input: UpdateSpreadsheetInput) {
    const name = input.name?.trim() || "Untitled";

    // Keep workbook_id stable (table requires it). Using instanceId is simplest.
    const workbookId = instanceId;

    const q = `
    INSERT INTO spreadsheets (instance_id, workbook_id, name, snapshot)
    VALUES ($1, $2, $3, $4::jsonb)
    ON CONFLICT (instance_id)
    DO UPDATE SET
      name = EXCLUDED.name,
      snapshot = EXCLUDED.snapshot,
      updated_at = now()
    RETURNING id, instance_id, workbook_id, name, snapshot, created_at, updated_at
  `;

    const r = await this.pg.query<SpreadsheetRow>(q, [
      instanceId,
      workbookId,
      name,
      JSON.stringify(input.snapshot),
    ]);

    return r.rows[0]!;
  }
}
