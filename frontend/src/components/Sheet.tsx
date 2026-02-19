import React from "react";
import type { PluginCtx } from "@ensera/plugin-frontend";
import { useSheetStore } from "../store/useSheetStore";
import {
  getSpreadsheetByInstance,
  upsertSpreadsheetByInstance,
} from "../api/spreadsheets";

function hashStringDjb2(str: string) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) hash = (hash * 33) ^ str.charCodeAt(i);
  return (hash >>> 0).toString(16);
}

type Props = { ctx: PluginCtx };

export default function Sheet({ ctx }: Props) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const instanceId = ctx.instanceId;

  const init = useSheetStore((s) => s.init);
  const dispose = useSheetStore((s) => s.dispose);

  const ready = useSheetStore((s) => s.instances[instanceId]?.ready ?? false);

  const saveSnapshot = useSheetStore((s) => s.saveSnapshot);
  const loadSnapshot = useSheetStore((s) => s.loadSnapshot);

  const setCell = useSheetStore((s) => s.setCell);
  const setGrid = useSheetStore((s) => s.setGrid);

  const [sheetId, setSheetId] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  const inFlightRef = React.useRef(false);
  const lastHashRef = React.useRef<string | null>(null);
  const loadedOnceRef = React.useRef(false);

  // ✅ mount Univer per instance
  React.useEffect(() => {
    if (!containerRef.current) return;
    init(instanceId, containerRef.current);

    return () => {
      dispose(instanceId);
    };
  }, [dispose, init, instanceId]);

  // ✅ auto-load by instance (once)
  React.useEffect(() => {
    if (!ready) return;
    if (loadedOnceRef.current) return;
    loadedOnceRef.current = true;

    (async () => {
      setStatus("idle");

      const r = await getSpreadsheetByInstance(ctx);
      if (!r.ok) {
        // 404 means: first time, nothing saved yet → keep blank workbook
        if (
          (r as any).status === 404 ||
          r.error?.message?.toLowerCase?.().includes("not found")
        ) {
          const snap = saveSnapshot(instanceId);
          if (snap) lastHashRef.current = hashStringDjb2(JSON.stringify(snap));
          setStatus("idle");
          return;
        }

        setStatus("error");
        console.error("Load by instance failed:", r.error);
        return;
      }

      loadSnapshot(instanceId, r.data.snapshot);
      setSheetId(r.data.id);

      lastHashRef.current = hashStringDjb2(JSON.stringify(r.data.snapshot));
      setStatus("saved");
    })();
  }, [ctx, instanceId, loadSnapshot, ready, saveSnapshot]);

  // ✅ upsert autosave by instance
  const saveToDb = React.useCallback(async () => {
    if (!ready) return;
    if (inFlightRef.current) return;

    const snap = saveSnapshot(instanceId);
    if (!snap) return;

    const str = JSON.stringify(snap);
    const hash = hashStringDjb2(str);

    if (lastHashRef.current && hash === lastHashRef.current) return;

    inFlightRef.current = true;
    setStatus("saving");

    try {
      const r = await upsertSpreadsheetByInstance(ctx, {
        name: "My Sheet",
        snapshot: snap,
      });

      if (!r.ok) throw new Error(r.error.message);

      setSheetId(r.data.id);
      lastHashRef.current = hash;
      setStatus("saved");
    } catch (e: any) {
      setStatus("error");
      console.error("Save failed:", e?.message ?? e);
    } finally {
      inFlightRef.current = false;
    }
  }, [ctx, instanceId, ready, saveSnapshot]);

  // autosave loop
  React.useEffect(() => {
    if (!ready) return;

    const timer = window.setInterval(() => void saveToDb(), 2000);
    return () => window.clearInterval(timer);
  }, [ready, saveToDb]);

  // manual buttons
  const onSaveNow = () => void saveToDb();

  const onReload = async () => {
    if (!ready) return;

    setStatus("idle");
    const r = await getSpreadsheetByInstance(ctx);
    if (!r.ok) {
      setStatus("error");
      console.error("Reload failed:", r.error);
      return;
    }

    loadSnapshot(instanceId, r.data.snapshot);
    setSheetId(r.data.id);
    lastHashRef.current = hashStringDjb2(JSON.stringify(r.data.snapshot));
    setStatus("saved");
  };

  // demo helper
  const addDemoData = () => {
    setCell(instanceId, "A1", "Name");
    setCell(instanceId, "B1", "Qty");
    setCell(instanceId, "C1", "Price");
    setCell(instanceId, "D1", "Total");

    setGrid(instanceId, "A2", [
      ["Apple", 2, 3, "=B2*C2"],
      ["Orange", 1, 4, "=B3*C3"],
      ["Banana", 5, 1.5, "=B4*C4"],
    ]);
  };

  return (
    <div className="h-screen w-full flex flex-col bg-gray-50">
      <div className=" bg-white flex items-center gap-2 w-full justify-end">
        <div className="ml-4 text-sm text-green-500 font-medium">
          {!ready && "Waiting for workbook..."}
          {ready && status === "idle" && "Idle"}
          {ready && status === "saving" && "Saving..."}
          {ready && status === "saved" && "Saved"}
          {ready && status === "error" && "Error"}
        </div>

        {/* {sheetId && (
          <div className="ml-4 text-xs opacity-60">
            db id: <span className="font-mono">{sheetId}</span>
          </div>
        )} */}
      </div>

      <div ref={containerRef} className="flex-1 min-h-0" />
    </div>
  );
}
