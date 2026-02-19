import { createStore } from "zustand/vanilla";
import { LocaleType, mergeLocales, type IWorkbookData } from "@univerjs/core";
import { createUniver } from "@univerjs/presets";
import { UniverSheetsCorePreset } from "@univerjs/preset-sheets-core";
import UniverPresetSheetsCoreEnUS from "@univerjs/preset-sheets-core/locales/en-US";

import "@univerjs/engine-formula/facade";
import "@univerjs/sheets/facade";
import "@univerjs/ui/facade";
import "@univerjs/sheets-ui/facade";

type UniverAPI = ReturnType<typeof createUniver>["univerAPI"];

export type SheetStoreState = {
  univerAPI: UniverAPI | null;
  initialized: boolean;
  ready: boolean;

  init: (container: HTMLElement) => void;
  dispose: () => void;

  createWorkbook: (snapshot: Partial<IWorkbookData>) => void;
  saveSnapshot: () => IWorkbookData | null;
  loadSnapshot: (snapshot: IWorkbookData) => void;

  addSheet: (name?: string) => void;

  setCell: (a1: string, value: string | number | null) => void;
  setGrid: (
    topLeftA1: string,
    values: Array<Array<string | number | null>>,
  ) => void;
};

export function createSheetStore() {
  return createStore<SheetStoreState>((set, get) => ({
    univerAPI: null,
    initialized: false,
    ready: false,

    init: (container) => {
      if (get().initialized) return;

      const { univerAPI } = createUniver({
        locale: LocaleType.EN_US,
        locales: {
          [LocaleType.EN_US]: mergeLocales(UniverPresetSheetsCoreEnUS),
        },
        presets: [UniverSheetsCorePreset({ container })],
      });

      set({ univerAPI, initialized: true, ready: false });

      get().createWorkbook({
        name: "My Workbook",
        sheetOrder: ["sheet-1", "sheet-2"],
        sheets: {
          "sheet-1": {
            id: "sheet-1",
            name: "Sheet1",
            rowCount: 200,
            columnCount: 26,
            cellData: {},
          },
          "sheet-2": {
            id: "sheet-2",
            name: "Sheet2",
            rowCount: 200,
            columnCount: 26,
            cellData: {},
          },
        },
      });

      let tries = 0;
      const t = window.setInterval(() => {
        tries += 1;
        const wb = univerAPI.getActiveWorkbook();
        if (wb) {
          window.clearInterval(t);
          set({ ready: true });
        }
        if (tries >= 50) window.clearInterval(t);
      }, 100);
    },

    dispose: () => {
      const api = get().univerAPI;
      if (!api) return;
      api.dispose();
      set({ univerAPI: null, initialized: false, ready: false });
    },

    createWorkbook: (snapshot) => {
      const api = get().univerAPI;
      if (!api) return;

      const wb = api.getActiveWorkbook();
      if (wb) api.disposeUnit(wb.getId());

      api.createWorkbook(snapshot);
    },

    saveSnapshot: () => {
      const api = get().univerAPI;
      if (!api) return null;

      const wb = api.getActiveWorkbook();
      if (!wb) return null;

      return wb.save() as IWorkbookData;
    },

    loadSnapshot: (snapshot) => {
      get().createWorkbook(snapshot);
    },

    addSheet: (name) => {
      const api = get().univerAPI;
      if (!api) return;

      const wb = api.getActiveWorkbook();
      if (!wb) return;

      wb.create(name ?? `Sheet${wb.getNumSheets() + 1}`, 200, 26);
    },

    setCell: (a1, value) => {
      const api = get().univerAPI;
      if (!api) return;

      const ws = api.getActiveWorkbook()?.getActiveSheet();
      if (!ws) return;

      ws.getRange(a1).setValue(value);
    },

    setGrid: (topLeftA1, values) => {
      const api = get().univerAPI;
      if (!api) return;

      const ws = api.getActiveWorkbook()?.getActiveSheet();
      if (!ws) return;

      const startCol = topLeftA1.match(/[A-Z]+/)?.[0] ?? "A";
      const startRow = Number(topLeftA1.match(/[0-9]+/)?.[0] ?? "1");

      const h = values.length;
      const w = values[0]?.length ?? 0;

      const colToNum = (col: string) => col.charCodeAt(0) - 65;
      const numToCol = (n: number) => String.fromCharCode(65 + n);

      const endCol = numToCol(colToNum(startCol) + (w - 1));
      const endRow = startRow + (h - 1);

      ws.getRange(`${startCol}${startRow}:${endCol}${endRow}`).setValues(
        values,
      );
    },
  }));
}
