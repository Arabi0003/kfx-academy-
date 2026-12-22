import { useState } from 'react';
import { Card, ConfirmDialog, ErrorState, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { errorMessage } from '../../../lib/db';
import MediaPicker from '../media/MediaPicker';
import { flag, loadSettings, saveSettings, text } from './settingsApi';

type Kind = 'text' | 'textarea' | 'email' | 'phone' | 'url' | 'media' | 'ga';
interface Field { key: string; label: string; kind: Kind; max?: number }
const GROUPS: Array<{ title: string; note?: string; fields: Field[] }> = [
  { title: 'Identity', note: 'Name, logo and icon. The logo and favicon replace the built-in ones where the site reads these settings.', fields: [
    { key: 'academy_name', label: 'Academy name', kind: 'text', max: 80 }, { key: 'website_title', label: 'Website title', kind: 'text', max: 80 },
    { key: 'website_description', label: 'Website description', kind: 'textarea', max: 320 }, { key: 'logo_url', label: 'Logo', kind: 'media' }, { key: 'favicon_url', label: 'Favicon (applied to the public site)', kind: 'media' } ] },
  { title: 'Search engines', fields: [{ key: 'seo_keywords', label: 'Keywords (comma separated)', kind: 'text', max: 200 }, { key: 'og_image', label: 'Sharing image', kind: 'media' }] },
  { title: 'Contact information', fields: [{ key: 'contact_email', label: 'Email', kind: 'email' }, { key: 'contact_phone', label: 'Phone', kind: 'phone' }, { key: 'contact_whatsapp', label: 'WhatsApp number', kind: 'phone' }, { key: 'contact_address', label: 'Address', kind: 'text', max: 200 }] },
  { title: 'Social media', fields: [{ key: 'social_telegram', label: 'Telegram', kind: 'url' }, { key: 'social_instagram', label: 'Instagram', kind: 'url' }, { key: 'social_tiktok', label: 'TikTok', kind: 'url' }, { key: 'social_x', label: 'X', kind: 'url' }] },
  { title: 'Footer and analytics', fields: [{ key: 'footer_copyright', label: 'Footer copyright line', kind: 'text', max: 160 }, { key: 'analytics_id', label: 'Google Analytics measurement ID (G-XXXXXXXX)', kind: 'ga' }] },
  { title: 'Announcement bar', note: 'Live on the public home page as soon as it is saved.', fields: [] },
  { title: 'Maintenance mode', note: 'Visitors see a maintenance page. The control centre, admin and student dashboards stay available.', fields: [] },
];

function problem(f: Field, v: string): string | null {
  const s = v.trim();
  if (!s) return null;
  if (f.kind === 'email' && !/^\S+@\S+\.\S+$/.test(s)) return `${f.label} is not a valid email address.`;
  if (f.kind === 'phone' && !/^\+?[0-9 ()-]{7,20}$/.test(s)) return `${f.label} is not a valid phone number.`;
  if ((f.kind === 'url' || f.kind === 'media') && !/^https:\/\/\S+$/i.test(s)) return `${f.label} must be an https:// address.`;
  if (f.kind === 'ga' && !/^G-[A-Z0-9]{4,14}$/.test(s)) return `${f.label} must look like G-ABC123XYZ.`;
  return null;
}

export default function SiteSettings() {
  useDocTitle('Site settings');
  const q = useAsync(loadSettings, []);
  const [edits, setEdits] = useState<Record<string, string | boolean>>({});
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [confirmMaint, setConfirmMaint] = useState(false);

  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const s = q.data ?? {};
  const val = (k: string): string => (k in edits ? String(edits[k]) : text(s, k));
  const on = (k: string): boolean => (k in edits ? edits[k] === true : flag(s, k));

  async function save(fields: Field[], extra: Record<string, unknown>, label: string) {
    for (const f of fields) {
      const p = problem(f, val(f.key));
      if (p) return setFlash({ kind: 'error', text: p });
    }
    try {
      setBusy(true);
      const entries: Record<string, unknown> = { ...extra };
      for (const f of fields) entries[f.key] = val(f.key).trim().slice(0, f.max ?? 400);
      await saveSettings(entries);
      setFlash({ kind: 'success', text: `${label} saved.` });
      setEdits({});
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
      setConfirmMaint(false);
    }
  }

  return (
    <>
      <PageHeader title="Site settings" subtitle="Website identity, contact details, social links, announcements and maintenance mode." />
      <Notice kind="info">The announcement bar, maintenance mode, favicon and analytics ID are applied to the public site. Other values are stored securely here and are ready for the public pages, but pages that still use built-in text do not read them yet.</Notice>
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}

      {GROUPS.map((g) => {
        if (g.title === 'Announcement bar') {
          return (
            <Card key={g.title} title={g.title}>
              <p className="pt-hint">{g.note}</p>
              <label className="pt-check"><input type="checkbox" checked={on('announcement_enabled')} onChange={(e) => setEdits({ ...edits, announcement_enabled: e.target.checked })} /><span>Show the announcement bar</span></label>
              <div className="pt-field"><label htmlFor="an-t">Announcement text</label><input id="an-t" className="pt-input" maxLength={200} value={val('announcement_text')} onChange={(e) => setEdits({ ...edits, announcement_text: e.target.value })} /></div>
              <div className="pt-form__actions"><button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => void save([], { announcement_enabled: on('announcement_enabled'), announcement_text: val('announcement_text').trim().slice(0, 200) }, 'Announcement')}>Save and publish</button></div>
            </Card>
          );
        }
        if (g.title === 'Maintenance mode') {
          return (
            <Card key={g.title} title={g.title}>
              <p className="pt-hint">{g.note}</p>
              <label className="pt-check"><input type="checkbox" checked={on('maintenance_enabled')} onChange={(e) => setEdits({ ...edits, maintenance_enabled: e.target.checked })} /><span>Maintenance mode is on</span></label>
              <div className="pt-field"><label htmlFor="mm-t">Message shown to visitors</label><textarea id="mm-t" className="pt-input" rows={3} maxLength={300} value={val('maintenance_message')} onChange={(e) => setEdits({ ...edits, maintenance_message: e.target.value })} /></div>
              <div className="pt-form__actions"><button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => (on('maintenance_enabled') && !flag(s, 'maintenance_enabled') ? setConfirmMaint(true) : void save([], { maintenance_enabled: on('maintenance_enabled'), maintenance_message: val('maintenance_message').trim().slice(0, 300) }, 'Maintenance settings'))}>Save</button></div>
            </Card>
          );
        }
        return (
          <Card key={g.title} title={g.title}>
            {g.note ? <p className="pt-hint">{g.note}</p> : null}
            <div className="pt-form__grid">
              {g.fields.map((f) => (
                <div key={f.key} className={`pt-field ${f.kind === 'textarea' ? 'pt-field--wide' : ''}`}>
                  <label htmlFor={`ss-${f.key}`}>{f.label}</label>
                  {f.kind === 'textarea' ? (
                    <textarea id={`ss-${f.key}`} className="pt-input" rows={3} maxLength={f.max} value={val(f.key)} onChange={(e) => setEdits({ ...edits, [f.key]: e.target.value })} />
                  ) : (
                    <div className="pt-assign">
                      <input id={`ss-${f.key}`} className="pt-input" type={f.kind === 'email' ? 'email' : 'text'} maxLength={f.max ?? 400} value={val(f.key)} onChange={(e) => setEdits({ ...edits, [f.key]: e.target.value })} />
                      {f.kind === 'media' ? <button type="button" className="pt-btn" onClick={() => setPick(f.key)}>Choose</button> : null}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="pt-form__actions"><button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => void save(g.fields, {}, g.title)}>Save</button></div>
          </Card>
        );
      })}

      {pick ? <MediaPicker onClose={() => setPick(null)} onPick={(m) => { setEdits({ ...edits, [pick]: String(m.url ?? '') }); setPick(null); }} /> : null}
      {confirmMaint ? (
        <ConfirmDialog
          title="Turn maintenance mode on?"
          message="Visitors to the public website will see the maintenance page instead of the site. The control centre and dashboards remain available."
          confirmLabel="Turn on"
          danger
          busy={busy}
          onConfirm={() => void save([], { maintenance_enabled: true, maintenance_message: val('maintenance_message').trim().slice(0, 300) }, 'Maintenance mode')}
          onCancel={() => setConfirmMaint(false)}
        />
      ) : null}
    </>
  );
}
