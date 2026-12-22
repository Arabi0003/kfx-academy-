import { AUTH_BASE, AUTH_CONFIGURED, AUTH_KEY, expireSession, getAccessToken } from './authApi';
import type { Row } from './rows';

export type FilterOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'ilike' | 'in' | 'is';
export type FilterValue = string | number | boolean | null | Array<string | number>;
export type Filter = [column: string, op: FilterOp, value: FilterValue];

export interface QueryOptions {
  select?: string;
  filters?: Filter[];
  /** PostgREST "or" group, for example "title.ilike.*abc*,slug.ilike.*abc*" */
  or?: string;
  order?: { column: string; ascending?: boolean };
  limit?: number;
  offset?: number;
  count?: boolean;
  anon?: boolean;
}

export class DbError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DbError';
    this.status = status;
  }
}

export const DB_NOT_CONNECTED = 'The academy database is not connected yet. Add the Supabase settings to .env.local and run supabase/kfx_portals.sql.';

function friendly(status: number, body: unknown): string {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const code = typeof b.code === 'string' ? b.code : '';
  const message = typeof b.message === 'string' ? b.message : '';
  if (code === '42501' || status === 403) return 'You do not have permission to do that.';
  if (code === '23505') return 'That record already exists.';
  if (code === '23503') return 'That record is linked to other data, so it cannot be changed or removed. Archive it instead.';
  if (code === '23514') return message.includes('Super Administrator') ? message : 'One of the values is not allowed. Please check the form.';
  if (code === '23502') return 'A required value is missing.';
  if (code === '22P02' || code === '22007' || code === '22008') return 'One of the values is not in the correct format.';
  if (code === 'PGRST202' || code === '42883' || code === '42P01' || code === 'PGRST205') {
    return 'The academy database is not fully set up yet. Run supabase/kfx_portals.sql in Supabase.';
  }
  return message || 'Something went wrong. Please try again.';
}

interface RequestInitLite {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  anon?: boolean;
}

async function request(path: string, init: RequestInitLite = {}): Promise<{ data: unknown; count: number | null }> {
  if (!AUTH_CONFIGURED) throw new DbError(DB_NOT_CONNECTED, 0);
  const send = async (token: string | null) =>
    fetch(`${AUTH_BASE}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        apikey: AUTH_KEY,
        Authorization: `Bearer ${token ?? AUTH_KEY}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });

  let res: Response;
  try {
    let token = init.anon ? null : await getAccessToken();
    res = await send(token);
    if (res.status === 401 && !init.anon) {
      token = await getAccessToken(true);
      if (!token) {
        expireSession();
        throw new DbError('Your session has expired. Please log in again.', 401);
      }
      res = await send(token);
      if (res.status === 401) {
        expireSession();
        throw new DbError('Your session has expired. Please log in again.', 401);
      }
    }
  } catch (e) {
    if (e instanceof DbError) throw e;
    throw new DbError('Could not reach the academy database. Check your connection and try again.', 0);
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) throw new DbError(friendly(res.status, data), res.status);
  const range = res.headers.get('content-range');
  const total = range ? Number(range.split('/')[1]) : NaN;
  return { data, count: Number.isFinite(total) ? total : null };
}

function encodeValue(value: FilterValue): string {
  if (Array.isArray(value)) return `(${value.map((v) => encodeURIComponent(String(v))).join(',')})`;
  if (value === null) return 'null';
  return encodeURIComponent(String(value));
}

/** Remove characters that would break a PostgREST "or" expression. */
export function cleanSearch(text: string): string {
  return text.replace(/[,()*%\\:]/g, ' ').trim().slice(0, 80);
}

function queryString(opts: QueryOptions): string {
  const parts: string[] = [`select=${encodeURIComponent(opts.select ?? '*')}`];
  for (const [col, op, value] of opts.filters ?? []) parts.push(`${encodeURIComponent(col)}=${op}.${encodeValue(value)}`);
  if (opts.or) parts.push(`or=(${opts.or})`);
  if (opts.order) parts.push(`order=${encodeURIComponent(opts.order.column)}.${opts.order.ascending === false ? 'desc' : 'asc'}`);
  if (opts.limit !== undefined) parts.push(`limit=${opts.limit}`);
  if (opts.offset) parts.push(`offset=${opts.offset}`);
  return parts.join('&');
}

export async function select(table: string, opts: QueryOptions = {}): Promise<{ rows: Row[]; count: number | null }> {
  const { data, count } = await request(`/rest/v1/${table}?${queryString(opts)}`, {
    anon: opts.anon,
    headers: opts.count ? { Prefer: 'count=exact' } : undefined,
  });
  return { rows: Array.isArray(data) ? (data as Row[]) : [], count };
}

export async function selectOne(table: string, opts: QueryOptions = {}): Promise<Row | null> {
  const { rows } = await select(table, { ...opts, limit: 1 });
  return rows[0] ?? null;
}

export async function countRows(table: string, filters: Filter[] = []): Promise<number> {
  const { count } = await select(table, { select: 'id', filters, limit: 1, count: true });
  return count ?? 0;
}

export async function insert(table: string, values: Row | Row[]): Promise<Row[]> {
  const { data } = await request(`/rest/v1/${table}`, { method: 'POST', body: values, headers: { Prefer: 'return=representation' } });
  return Array.isArray(data) ? (data as Row[]) : [];
}

export async function upsert(table: string, values: Row | Row[], onConflict: string): Promise<void> {
  await request(`/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`, {
    method: 'POST',
    body: values,
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
  });
}

export async function update(table: string, filters: Filter[], values: Row): Promise<Row[]> {
  const qs = filters.map(([c, op, v]) => `${encodeURIComponent(c)}=${op}.${encodeValue(v)}`).join('&');
  const { data } = await request(`/rest/v1/${table}?${qs}`, { method: 'PATCH', body: values, headers: { Prefer: 'return=representation' } });
  const rows = Array.isArray(data) ? (data as Row[]) : [];
  if (rows.length === 0) throw new DbError('Nothing was changed. You may not have permission, or the record no longer exists.', 403);
  return rows;
}

export async function remove(table: string, filters: Filter[]): Promise<void> {
  const qs = filters.map(([c, op, v]) => `${encodeURIComponent(c)}=${op}.${encodeValue(v)}`).join('&');
  const { data } = await request(`/rest/v1/${table}?${qs}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
  if (Array.isArray(data) && data.length === 0) throw new DbError('Nothing was removed. You may not have permission, or the record no longer exists.', 403);
}

export async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}, anon = false): Promise<T> {
  const { data } = await request(`/rest/v1/rpc/${fn}`, { method: 'POST', body: args, anon });
  return data as T;
}

/** Call a Supabase Edge Function as the signed-in user. */
export async function callFunction<T = unknown>(name: string, body: Record<string, unknown>): Promise<T> {
  if (!AUTH_CONFIGURED) throw new DbError(DB_NOT_CONNECTED, 0);
  const token = await getAccessToken();
  if (!token) throw new DbError('Your session has expired. Please log in again.', 401);
  let res: Response;
  try {
    res = await fetch(`${AUTH_BASE}/functions/v1/${name}`, {
      method: 'POST',
      headers: { apikey: AUTH_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new DbError('Could not reach the server function. Check your connection and try again.', 0);
  }
  if (res.status === 404) throw new DbError(`The server function "${name}" is not deployed yet. See docs/PORTALS_SETUP.md.`, 404);
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message = typeof data === 'object' && data !== null && typeof (data as Row).error === 'string' ? String((data as Row).error) : 'The request failed.';
    throw new DbError(message, res.status);
  }
  return data as T;
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong. Please try again.';
}
