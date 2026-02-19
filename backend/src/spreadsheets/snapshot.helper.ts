export function assertLooksLikeWorkbookSnapshot(snapshot: unknown) {
  if (!snapshot || typeof snapshot !== "object") {
    throw new Error("snapshot must be an object");
  }

  const s = snapshot as any;

  if (!s.id || typeof s.id !== "string") {
    throw new Error("snapshot.id (workbookId) missing");
  }

  if (!s.sheets || typeof s.sheets !== "object") {
    throw new Error("snapshot.sheets missing");
  }

  if (!Array.isArray(s.sheetOrder)) {
    throw new Error("snapshot.sheetOrder missing");
  }
}

export function getWorkbookIdFromSnapshot(snapshot: unknown): string {
  const s = snapshot as any;
  return String(s.id);
}
