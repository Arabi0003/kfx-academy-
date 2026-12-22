import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { themeCss } from '../lib/themeEngine';
import { settingText, useSiteRuntime } from './runtime';

const PRIVATE = /^\/(control|admin|student|portal)(\/|$)/;

/** Applies the published theme, favicon and analytics id. Does nothing inside the dashboards. */
export default function RuntimeEffects() {
  const rt = useSiteRuntime();
  const { pathname } = useLocation();
  const isPrivate = PRIVATE.test(pathname);

  useEffect(() => {
    let el = document.getElementById('kfx-theme');
    if (isPrivate || !rt?.theme) {
      el?.remove();
      return;
    }
    if (!el) {
      el = document.createElement('style');
      el.id = 'kfx-theme';
      document.head.appendChild(el);
    }
    el.textContent = themeCss(rt.theme);
  }, [rt, isPrivate]);

  useEffect(() => {
    const url = settingText(rt, 'favicon_url');
    if (!/^https:\/\/\S+$/i.test(url)) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = url;
  }, [rt]);

  useEffect(() => {
    const id = settingText(rt, 'analytics_id');
    if (isPrivate || !/^G-[A-Z0-9]{4,14}$/.test(id) || document.getElementById('kfx-gtag')) return;
    const s = document.createElement('script');
    s.id = 'kfx-gtag';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(s);
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer ?? [];
    const push = (...args: unknown[]) => w.dataLayer?.push(args);
    push('js', new Date());
    push('config', id);
  }, [rt, isPrivate]);

  return null;
}
