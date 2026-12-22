import { select, upsert } from '../../../lib/db';

const PRIVATE_KEYS = ['email_provider_configured'];

export async function loadSettings(): Promise<Record<string, unknown>> {
  const { rows } = await select('website_settings', { limit: 200 });
  const map: Record<string, unknown> = {};
  for (const r of rows) map[String(r.key)] = r.value;
  return map;
}

export async function saveSettings(entries: Record<string, unknown>): Promise<void> {
  const rows = Object.entries(entries).map(([key, value]) => ({ key, value, is_public: !PRIVATE_KEYS.includes(key) }));
  await upsert('website_settings', rows, 'key');
}

export const text = (m: Record<string, unknown>, k: string): string => (typeof m[k] === 'string' ? (m[k] as string) : '');
export const flag = (m: Record<string, unknown>, k: string): boolean => m[k] === true;
export const numeric = (m: Record<string, unknown>, k: string, d: number): number => (typeof m[k] === 'number' ? (m[k] as number) : d);
