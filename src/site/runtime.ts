import { useEffect, useState } from 'react';
import { select } from '../lib/db';
import { normalizeTokens } from '../lib/themeEngine';
import type { ThemeTokens } from '../lib/themeEngine';
import type { Row } from '../lib/rows';

export interface PublicSlide {
  id: string;
  url: string;
  alt: string;
  desktop: string;
  mobile: string;
}

export interface SiteRuntime {
  settings: Record<string, unknown>;
  theme: ThemeTokens | null;
  slides: PublicSlide[];
}

const EMPTY: SiteRuntime = { settings: {}, theme: null, slides: [] };
let cached: Promise<SiteRuntime> | null = null;

/** Loads the published site configuration once per visit. It never throws: when the database is unavailable the site simply looks as built. */
export function loadRuntime(): Promise<SiteRuntime> {
  if (!cached) {
    cached = (async () => {
      try {
        const [settings, theme, slides] = await Promise.all([
          select('public_settings', { anon: true, limit: 200 }),
          select('public_theme', { anon: true, limit: 1 }),
          select('public_hero_slides', { anon: true, order: { column: 'sort_order' }, limit: 30 }),
        ]);
        const map: Record<string, unknown> = {};
        for (const r of settings.rows) map[String(r.key)] = r.value;
        const t = theme.rows[0];
        return {
          settings: map,
          theme: t ? normalizeTokens(t.tokens) : null,
          slides: slides.rows.map((r: Row) => ({
            id: String(r.id),
            url: String(r.image_url ?? ''),
            alt: String(r.image_alt ?? ''),
            desktop: String(r.position_desktop ?? 'center'),
            mobile: String(r.position_mobile ?? 'center'),
          })),
        } satisfies SiteRuntime;
      } catch {
        return EMPTY;
      }
    })();
  }
  return cached;
}

export function useSiteRuntime(): SiteRuntime | null {
  const [rt, setRt] = useState<SiteRuntime | null>(null);
  useEffect(() => {
    let alive = true;
    void loadRuntime().then((r) => {
      if (alive) setRt(r);
    });
    return () => {
      alive = false;
    };
  }, []);
  return rt;
}

export function settingText(rt: SiteRuntime | null, key: string): string {
  const v = rt?.settings[key];
  return typeof v === 'string' ? v : '';
}
export function settingNumber(rt: SiteRuntime | null, key: string, fallback: number): number {
  const v = rt?.settings[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}
