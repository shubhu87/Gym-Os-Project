const systemSeedPrefix = "__schema__";

export function buildSystemSeedId(collectionName: string) {
  return `${systemSeedPrefix}${collectionName}`;
}

export function isSystemSeedDoc(value: unknown) {
  if (!value || typeof value !== "object") return false;
  const record = value as { id?: unknown; isSystemSeed?: unknown };
  return (
    record.isSystemSeed === true ||
    (typeof record.id === "string" && record.id.startsWith(systemSeedPrefix))
  );
}

export function filterSystemSeedDocs<T>(rows: T[]) {
  return rows.filter((row) => !isSystemSeedDoc(row));
}
