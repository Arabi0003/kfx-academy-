import { useEffect, useState } from 'react';
import { select } from '../../lib/db';
import '../siteBanner.css';

/** Announcement bar controlled from Admin > Website content. Shows nothing until it is switched on. */
export default function SiteBanner() {
  const [text, setText] = useState('');
  useEffect(() => {
    let alive = true;
    select('academy_settings', { anon: true, filters: [['key', 'in', ['home_banner_enabled', 'home_banner_text']]], limit: 5 })
      .then(({ rows }) => {
        if (!alive) return;
        const enabled = rows.some((r) => r.key === 'home_banner_enabled' && r.value === true);
        const row = rows.find((r) => r.key === 'home_banner_text');
        setText(enabled && typeof row?.value === 'string' ? row.value.trim() : '');
      })
      .catch(() => {
        /* the public homepage must never break because of the announcement bar */
      });
    return () => {
      alive = false;
    };
  }, []);
  if (!text) return null;
  return (
    <aside className="site-banner" role="status">
      {text}
    </aside>
  );
}
