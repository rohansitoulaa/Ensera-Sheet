import { create } from "zustand";

import { LocaleType, mergeLocales, type IWorkbookData } from "@univerjs/core";
import { createUniver } from "@univerjs/presets";
import { UniverSheetsCorePreset } from "@univerjs/preset-sheets-core";
import UniverPresetSheetsCoreEnUS from "@univerjs/preset-sheets-core/locales/en-US";

// Facade helpers
import "@univerjs/engine-formula/facade";
import "@univerjs/sheets/facade";
import "@univerjs/ui/facade";
import "@univerjs/sheets-ui/facade";

type UniverAPI = ReturnType<typeof createUniver>["univerAPI"];

type InstanceState = {
  univerAPI: UniverAPI | null;
  initialized: boolean;
  ready: boolean;
};

type Store = {
  instances: Record<string, InstanceState>;

  init: (instanceId: string, container: HTMLElement) => void;
  dispose: (instanceId: string) => void;

  createWorkbook: (
    instanceId: string,
    snapshot: Partial<IWorkbookData>,
  ) => void;

  saveSnapshot: (instanceId: string) => IWorkbookData | null;
  loadSnapshot: (instanceId: string, snapshot: IWorkbookData) => void;

  addSheet: (instanceId: string, name?: string) => void;

  setCell: (
    instanceId: string,
    a1: string,
    value: string | number | null,
  ) => void;

  setGrid: (
    instanceId: string,
    topLeftA1: string,
    values: Array<Array<string | number | null>>,
  ) => void;
};

function getDefaultWorkbookSnapshot(): Partial<IWorkbookData> {
  return {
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
  };
}

function getInst(
  instances: Record<string, InstanceState>,
  instanceId: string,
): InstanceState {
  return (
    instances[instanceId] ?? {
      univerAPI: null,
      initialized: false,
      ready: false,
    }
  );
}

export const useSheetStore = create<Store>((set, get) => ({
  instances: {},

  init: (instanceId, container) => {
    const inst = getInst(get().instances, instanceId);
    if (inst.initialized) return;

    const { univerAPI } = createUniver({
      locale: LocaleType.EN_US,
      locales: {
        [LocaleType.EN_US]: mergeLocales(UniverPresetSheetsCoreEnUS),
      },
      presets: [UniverSheetsCorePreset({ container })],
    });

    set((s) => ({
      instances: {
        ...s.instances,
        [instanceId]: { univerAPI, initialized: true, ready: false },
      },
    }));

    // Create workbook for THIS instance only
    get().createWorkbook(instanceId, getDefaultWorkbookSnapshot());

    // Mark ready once active workbook exists (poll a few times)
    let tries = 0;
    const t = window.setInterval(() => {
      tries += 1;

      const api = get().instances[instanceId]?.univerAPI;
      const wb = api?.getActiveWorkbook();

      if (wb) {
        window.clearInterval(t);
        set((s) => ({
          instances: {
            ...s.instances,
            [instanceId]: {
              ...getInst(s.instances, instanceId),
              ready: true,
            },
          },
        }));
      }

      if (tries >= 50) window.clearInterval(t);
    }, 100);
  },

  dispose: (instanceId) => {
    const api = get().instances[instanceId]?.univerAPI;
    if (!api) return;

    api.dispose();

    set((s) => {
      const next = { ...s.instances };
      delete next[instanceId];
      return { instances: next };
    });
  },

  createWorkbook: (instanceId, snapshot) => {
    const api = get().instances[instanceId]?.univerAPI;
    if (!api) return;

    const wb = api.getActiveWorkbook();
    if (wb) api.disposeUnit(wb.getId());

    api.createWorkbook(snapshot);
  },

  saveSnapshot: (instanceId) => {
    const api = get().instances[instanceId]?.univerAPI;
    if (!api) return null;

    const wb = api.getActiveWorkbook();
    if (!wb) return null;

    return wb.save() as IWorkbookData;
  },

  loadSnapshot: (instanceId, snapshot) => {
    get().createWorkbook(instanceId, snapshot);
  },

  addSheet: (instanceId, name) => {
    const api = get().instances[instanceId]?.univerAPI;
    if (!api) return;

    const wb = api.getActiveWorkbook();
    if (!wb) return;

    wb.create(name ?? `Sheet${wb.getNumSheets() + 1}`, 200, 26);
  },

  setCell: (instanceId, a1, value) => {
    const api = get().instances[instanceId]?.univerAPI;
    if (!api) return;

    const ws = api.getActiveWorkbook()?.getActiveSheet();
    if (!ws) return;

    ws.getRange(a1).setValue(value);
  },

  setGrid: (instanceId, topLeftA1, values) => {
    const api = get().instances[instanceId]?.univerAPI;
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

    ws.getRange(`${startCol}${startRow}:${endCol}${endRow}`).setValues(values);
  },
}));
