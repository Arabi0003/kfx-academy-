import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, ErrorState, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { errorMessage, select, upsert } from '../../../lib/db';
import type { Row } from '../../../lib/rows';

interface Item {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'bool' | 'url';
}
const GROUPS: Array<{ title: string; note?: string; items: Item[] }> = [
  {
    title: 'Homepage announcement bar',
    note: 'This one is live: the public homepage shows the bar while it is switched on.',
    items: [
      { key: 'home_banner_enabled', label: 'Show the announcement bar', type: 'bool' },
      { key: 'home_banner_text', label: 'Announcement text', type: 'text' },
    ],
  },
  {
    title: 'Academy and founder',
    items: [
      { key: 'academy_description', label: 'Academy description', type: 'textarea' },
      { key: 'founder_profile', label: 'Founder profile', type: 'textarea' },
    ],
  },
  {
    title: 'Contact information',
    items: [
      { key: 'contact_email', label: 'Contact email', type: 'text' },
      { key: 'contact_phone', label: 'Contact phone', type: 'text' },
      { key: 'contact_whatsapp', label: 'WhatsApp number', type: 'text' },
    ],
  },
  {
    title: 'Social links',
    items: [
      { key: 'social_telegram', label: 'Telegram', type: 'url' },
      { key: 'social_instagram', label: 'Instagram', type: 'url' },
      { key: 'social_tiktok', label: 'TikTok', type: 'url' },
      { key: 'social_x', label: 'X', type: 'url' },
    ],
  },
  {
    title: 'Community resources (students only)',
    items: [
      { key: 'community_telegram', label: 'Student community link', type: 'url' },
      { key: 'community_notice', label: 'Community notice', type: 'textarea' },
    ],
  },
];

type Values = Record<string, string | boolean>;
interface Testimonial {
  name: string;
  role: string;
  quote: string;
  authorised: boolean;
}

function toValues(rows: Row[]): { values: Values; testimonials: Testimonial[] } {
  const values: Values = {};
  let testimonials: Testimonial[] = [];
  for (const r of rows) {
    const key = String(r.key);
    if (key === 'testimonials' && Array.isArray(r.value)) {
      testimonials = (r.value as unknown[]).map((t) => {
        const o = (typeof t === 'object' && t !== null ? t : {}) as Row;
        return { name: String(o.name ?? ''), role: String(o.role ?? ''), quote: String(o.quote ?? ''), authorised: o.authorised === true };
      });
    } else if (typeof r.value === 'boolean') values[key] = r.value;
    else values[key] = typeof r.value === 'string' ? r.value : '';
  }
  return { values, testimonials };
}

export default function WebsiteContent() {
  useDocTitle('Website content');
  const q = useAsync(async () => toValues((await select('academy_settings', { filters: [['area', 'eq', 'website']], limit: 100 })).rows), []);
  const [edits, setEdits] = useState<Values>({});
  const [tEdits, setTEdits] = useState<Testimonial[] | null>(null);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const base = q.data?.values ?? {};
  const value = (key: string): string | boolean => (key in edits ? (edits[key] as string | boolean) : (base[key] ?? ''));
  const testimonials = tEdits ?? q.data?.testimonials ?? [];

  async function save(keys: string[], label: string) {
    try {
      setBusy(true);
      const rows = keys.map((key) => ({ key, value: value(key), area: 'website', is_public: !key.startsWith('community_') }));
      await upsert('academy_settings', rows, 'key');
      setFlash({ kind: 'success', text: `${label} saved.` });
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  async function saveTestimonials() {
    try {
      setBusy(true);
      const clean = testimonials.filter((t) => t.name.trim() && t.quote.trim());
      await upsert('academy_settings', { key: 'testimonials', value: clean, area: 'website', is_public: true }, 'key');
      setTEdits(null);
      setFlash({ kind: 'success', text: 'Testimonials saved.' });
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  const setT = (i: number, patch: Partial<Testimonial>) => setTEdits(testimonials.map((t, n) => (n === i ? { ...t, ...patch } : t)));

  return (
    <>
      <PageHeader title="Website content" subtitle="Edit the text and links the academy website uses." />
      <Notice kind="info">
        The announcement bar is already connected to the public homepage. The other fields are saved securely here and are ready to be wired into each public page. Featured courses are chosen in <Link to="/admin/courses">Courses</Link>, and featured market updates in <Link to="/admin/analysis">Market analysis</Link>.
      </Notice>
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}

      {GROUPS.map((g) => (
        <Card key={g.title} title={g.title}>
          {g.note ? <p className="pt-hint">{g.note}</p> : null}
          <div className="pt-form__grid">
            {g.items.map((it) => (
              <div key={it.key} className={`pt-field ${it.type === 'textarea' ? 'pt-field--wide' : ''}`}>
                <label htmlFor={`wc-${it.key}`}>{it.label}</label>
                {it.type === 'bool' ? (
                  <label className="pt-check">
                    <input id={`wc-${it.key}`} type="checkbox" checked={value(it.key) === true} onChange={(e) => setEdits({ ...edits, [it.key]: e.target.checked })} />
                    <span>On</span>
                  </label>
                ) : it.type === 'textarea' ? (
                  <textarea id={`wc-${it.key}`} className="pt-input" rows={4} value={String(value(it.key))} onChange={(e) => setEdits({ ...edits, [it.key]: e.target.value })} />
                ) : (
                  <input id={`wc-${it.key}`} className="pt-input" type={it.type === 'url' ? 'url' : 'text'} value={String(value(it.key))} onChange={(e) => setEdits({ ...edits, [it.key]: e.target.value })} />
                )}
              </div>
            ))}
          </div>
          <div className="pt-form__actions">
            <button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => void save(g.items.map((i) => i.key), g.title)}>
              Save
            </button>
          </div>
        </Card>
      ))}

      <Card title="Testimonials">
        <Notice kind="info">Only publish testimonials from real students who gave you permission. Tick “Authorised” once you have it.</Notice>
        {testimonials.length === 0 ? <p className="pt-hint">No testimonials yet.</p> : null}
        {testimonials.map((t, i) => (
          <div key={i} className="pt-testimonial">
            <div className="pt-form__grid">
              <div className="pt-field">
                <label htmlFor={`t-name-${i}`}>Name</label>
                <input id={`t-name-${i}`} className="pt-input" value={t.name} onChange={(e) => setT(i, { name: e.target.value })} />
              </div>
              <div className="pt-field">
                <label htmlFor={`t-role-${i}`}>Role or location</label>
                <input id={`t-role-${i}`} className="pt-input" value={t.role} onChange={(e) => setT(i, { role: e.target.value })} />
              </div>
              <div className="pt-field pt-field--wide">
                <label htmlFor={`t-quote-${i}`}>Quote</label>
                <textarea id={`t-quote-${i}`} className="pt-input" rows={3} value={t.quote} onChange={(e) => setT(i, { quote: e.target.value })} />
              </div>
            </div>
            <label className="pt-check">
              <input type="checkbox" checked={t.authorised} onChange={(e) => setT(i, { authorised: e.target.checked })} />
              <span>Authorised by the student to be shown publicly</span>
            </label>
            <button type="button" className="pt-btn pt-btn--sm pt-btn--danger-ghost" onClick={() => setTEdits(testimonials.filter((_, n) => n !== i))}>
              Remove
            </button>
          </div>
        ))}
        <div className="pt-form__actions">
          <button type="button" className="pt-btn" onClick={() => setTEdits([...testimonials, { name: '', role: '', quote: '', authorised: false }])}>
            Add testimonial
          </button>
          <button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => void saveTestimonials()}>
            Save testimonials
          </button>
        </div>
      </Card>
    </>
  );
}
