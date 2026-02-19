import * as React from "react";
import { useStore } from "zustand";
import type { SheetStoreState } from "./createSheetStore";
import { createSheetStore } from "./createSheetStore";

type SheetStoreApi = ReturnType<typeof createSheetStore>;

const SheetStoreContext = React.createContext<SheetStoreApi | null>(null);

export function SheetStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const storeRef = React.useRef<SheetStoreApi | null>(null);
  if (!storeRef.current) storeRef.current = createSheetStore();

  return (
    <SheetStoreContext.Provider value={storeRef.current}>
      {children}
    </SheetStoreContext.Provider>
  );
}

export function useSheetStore<T>(selector: (s: SheetStoreState) => T): T {
  const store = React.useContext(SheetStoreContext);
  if (!store)
    throw new Error("useSheetStore must be used inside SheetStoreProvider");
  return useStore(store, selector);
}
