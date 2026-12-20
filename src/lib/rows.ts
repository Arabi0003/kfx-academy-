export type Row = Record<string, unknown>;

/** Read a value from a row; "course.title" reads the nested object that PostgREST embeds. */
export function get(row: Row | null | undefined, path: string): unknown {
  let cur: unknown = row;
  for (const part of path.split('.')) {
    if (typeof cur !== 'object' || cur === null) return undefined;
    cur = (cur as Row)[part];
  }
  return cur;
}

export function str(row: Row | null | undefined, path: string): string {
  const v = get(row, path);
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

export function num(row: Row | null | undefined, path: string): number {
  const v = Number(get(row, path));
  return Number.isFinite(v) ? v : 0;
}

export function bool(row: Row | null | undefined, path: string): boolean {
  return get(row, path) === true;
}
