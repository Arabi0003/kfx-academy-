import { useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { Card, ConfirmDialog, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { errorMessage, insert, remove, select, update } from '../../../lib/db';
import { bool, num, str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';
import { safeUrl } from '../../../site/blocks';
import MediaPicker from '../media/MediaPicker';
import { flag, loadSettings, numeric, saveSettings, text } from '../settings/settingsApi';

type Tab = 'slides' | 'text' | 'behaviour';
type Device = 'phone' | 'tablet' | 'desktop';
const POSITIONS = ['center', 'top', 'bottom', 'left', 'right', 'center 25%', 'center 35%', 'center 65%', 'center 75%', 'left 30%', 'right 30%'];
const WIDTH: Record<Device, string> = { phone: '320px', tablet: '560px', desktop: '100%' };

interface Line { pre: string; key: string; tone: 'gold' | 'cyan' }
const toLines = (v: unknown): Line[] => {
  const arr = Array.isArray(v) ? v : [];
  const lines = arr.map((x) => (typeof x === 'object' && x !== null ? (x as Record<string, unknown>) : {})).map((x) => ({ pre: typeof x.pre === 'string' ? x.pre : '', key: typeof x.key === 'string' ? x.key : '', tone: x.tone === 'cyan' ? ('cyan' as const) : ('gold' as const) }));
  while (lines.length < 3) lines.push({ pre: '', key: '', tone: 'gold' });
  return lines.slice(0, 3);
};

export default function HeroManager() {
  useDocTitle('Hero slideshow');
  const [tab, setTab] = useState<Tab>('slides');
  const [device, setDevice] = useState<Device>('desktop');
  const slides = useAsync(async () => (await select('hero_slides', { order: { column: 'sort_order' }, limit: 60 })).rows, []);
  const settings = useAsync(loadSettings, []);
  const [pick, setPick] = useState(false);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<Row | null>(null);
  const [edit, setEdit] = useState<Record<string, unknown>>({});
  const [lines, setLines] = useState<Line[] | null>(null);

  const rows = slides.data ?? [];
  const s = settings.data ?? {};
  const val = (k: string, fallback = ''): string => (k in edit ? String(edit[k]) : text(s, k) || fallback);
  const on = 'hero_text_enabled' in edit ? edit.hero_text_enabled === true : flag(s, 'hero_text_enabled');
  const curLines = lines ?? toLines(s.hero_lines);

  async function run(fn: () => Promise<string>) {
    setBusy(true);
    try {
      setFlash({ kind: 'success', text: await fn() });
      slides.reload();
      settings.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  const patch = (id: string, v: Row) => run(async () => { await update('hero_slides', [['id', 'eq', id]], v); return 'Saved.'; });
  const swap = (a: Row, b: Row) => run(async () => {
    await update('hero_slides', [['id', 'eq', str(a, 'id')]], { sort_order: num(b, 'sort_order') });
    await update('hero_slides', [['id', 'eq', str(b, 'id')]], { sort_order: num(a, 'sort_order') });
    return 'Order changed.';
  });

  function saveText() {
    for (const [k, u] of [['hero_cta1_url', val('hero_cta1_url')], ['hero_cta2_url', val('hero_cta2_url')]] as const) {
      if (u && !safeUrl(u)) return setFlash({ kind: 'error', text: `${k === 'hero_cta1_url' ? 'Button 1' : 'Button 2'} needs a valid link (/page or https://…).` });
    }
    void run(async () => {
      await saveSettings({
        hero_text_enabled: on, hero_eyebrow: val('hero_eyebrow').slice(0, 80), hero_brand: val('hero_brand').slice(0, 60),
        hero_lines: curLines.filter((l) => l.pre.trim() || l.key.trim()), hero_lede: val('hero_lede').slice(0, 400),
        hero_cta1_label: val('hero_cta1_label').slice(0, 40), hero_cta1_url: val('hero_cta1_url'), hero_cta2_label: val('hero_cta2_label').slice(0, 40), hero_cta2_url: val('hero_cta2_url'),
      });
      setEdit({});
      setLines(null);
      return 'Hero text saved. It is live on the home page now.';
    });
  }

  function saveBehaviour() {
    void run(async () => {
      const secs = Math.min(20, Math.max(3, Number(val('secs', String(numeric(s, 'hero_interval_ms', 7000) / 1000)))));
      await saveSettings({ hero_interval_ms: Math.round(secs * 1000), hero_transition: val('hero_transition', text(s, 'hero_transition') || 'fade'), hero_overlay: Math.min(100, Math.max(20, Number(val('overlay', String(numeric(s, 'hero_overlay', 65)))))) });
      setEdit({});
      return 'Slideshow behaviour saved.';
    });
  }

  const first = rows.find((r) => bool(r, 'is_active'));
  const overlay = Math.min(1, Math.max(0.2, Number(val('overlay', String(numeric(s, 'hero_overlay', 65)))) / 65));
  const pos = first ? str(first, device === 'phone' ? 'position_mobile' : 'position_desktop') : 'center';

  return (
    <>
      <PageHeader title="Hero slideshow" subtitle="The large images and headline at the top of the home page. Changes are live as soon as you save them." />
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      <div className="pt-tabs" role="tablist">
        {(['slides', 'text', 'behaviour'] as Tab[]).map((t) => (<button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'is-active' : ''} onClick={() => setTab(t)}>{t === 'slides' ? 'Images' : t === 'text' ? 'Headline and buttons' : 'Behaviour'}</button>))}
      </div>

      {tab === 'slides' ? (
        <Card title="Slideshow images" actions={<button type="button" className="pt-btn pt-btn--primary" onClick={() => setPick(true)}>Add image</button>}>
          <p className="pt-hint">With no active images here, the home page keeps using the images it was built with. Use wide, high-quality photos (at least 1600 px).</p>
          {slides.error ? <ErrorState message={slides.error} onRetry={slides.reload} /> : null}
          {slides.loading && !slides.data ? <Skeleton rows={3} /> : rows.length === 0 ? <EmptyState title="No managed images yet" text="Add an image from the media library." /> : (
            <ul className="cc-slides">
              {rows.map((r, i) => (
                <li key={str(r, 'id')} className={bool(r, 'is_active') ? '' : 'is-off'}>
                  <img src={str(r, 'image_url')} alt={str(r, 'image_alt')} loading="lazy" width={140} height={80} />
                  <div className="cc-slides__body">
                    <input className="pt-input" aria-label="Slide name" defaultValue={str(r, 'title')} onBlur={(e) => { if (e.target.value.trim() && e.target.value !== str(r, 'title')) void patch(str(r, 'id'), { title: e.target.value.trim() }); }} />
                    <div className="pt-form__grid">
                      <div className="pt-field"><label>Desktop focus</label><select className="pt-input" value={str(r, 'position_desktop')} onChange={(e) => void patch(str(r, 'id'), { position_desktop: e.target.value })}>{POSITIONS.map((p) => (<option key={p} value={p}>{p}</option>))}</select></div>
                      <div className="pt-field"><label>Mobile focus</label><select className="pt-input" value={str(r, 'position_mobile')} onChange={(e) => void patch(str(r, 'id'), { position_mobile: e.target.value })}>{POSITIONS.map((p) => (<option key={p} value={p}>{p}</option>))}</select></div>
                    </div>
                    <label className="pt-check"><input type="checkbox" checked={bool(r, 'is_active')} onChange={(e) => void patch(str(r, 'id'), { is_active: e.target.checked })} /><span>Active (shown on the home page)</span></label>
                  </div>
                  <div className="cc-slides__ctl">
                    <button type="button" className="pt-iconbtn" aria-label="Move earlier" disabled={i === 0 || busy} onClick={() => { const o = rows[i - 1]; if (o) void swap(r, o); }}><ArrowUp size={16} /></button>
                    <button type="button" className="pt-iconbtn" aria-label="Move later" disabled={i === rows.length - 1 || busy} onClick={() => { const o = rows[i + 1]; if (o) void swap(r, o); }}><ArrowDown size={16} /></button>
                    <button type="button" className="pt-iconbtn pt-iconbtn--danger" aria-label="Remove image" onClick={() => setDel(r)}><Trash2 size={16} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {tab === 'text' ? (
        <Card title="Headline, description and buttons">
          <label className="pt-check"><input type="checkbox" checked={on} onChange={(e) => setEdit({ ...edit, hero_text_enabled: e.target.checked })} /><span>Use this text instead of the headline built into the site</span></label>
          <div className="pt-form__grid">
            <div className="pt-field"><label>Small line above the headline</label><input className="pt-input" value={val('hero_eyebrow')} maxLength={80} onChange={(e) => setEdit({ ...edit, hero_eyebrow: e.target.value })} /></div>
            <div className="pt-field"><label>Brand name</label><input className="pt-input" value={val('hero_brand')} maxLength={60} onChange={(e) => setEdit({ ...edit, hero_brand: e.target.value })} /></div>
            {curLines.map((l, i) => (
              <div key={i} className="pt-field pt-field--wide">
                <label>Headline line {i + 1}</label>
                <div className="pt-assign">
                  <input className="pt-input" placeholder="Plain words" value={l.pre} maxLength={60} onChange={(e) => setLines(curLines.map((x, n) => (n === i ? { ...x, pre: e.target.value } : x)))} />
                  <input className="pt-input" placeholder="Highlighted word" value={l.key} maxLength={40} onChange={(e) => setLines(curLines.map((x, n) => (n === i ? { ...x, key: e.target.value } : x)))} />
                  <select className="pt-input" aria-label="Highlight colour" value={l.tone} onChange={(e) => setLines(curLines.map((x, n) => (n === i ? { ...x, tone: e.target.value === 'cyan' ? 'cyan' : 'gold' } : x)))}><option value="gold">Gold</option><option value="cyan">Blue</option></select>
                </div>
              </div>
            ))}
            <div className="pt-field pt-field--wide"><label>Supporting description</label><textarea className="pt-input" rows={3} maxLength={400} value={val('hero_lede')} onChange={(e) => setEdit({ ...edit, hero_lede: e.target.value })} /></div>
            <div className="pt-field"><label>Button 1 label</label><input className="pt-input" value={val('hero_cta1_label')} maxLength={40} onChange={(e) => setEdit({ ...edit, hero_cta1_label: e.target.value })} /></div>
            <div className="pt-field"><label>Button 1 link</label><input className="pt-input" placeholder="/sign-up or https://…" value={val('hero_cta1_url')} onChange={(e) => setEdit({ ...edit, hero_cta1_url: e.target.value })} /></div>
            <div className="pt-field"><label>Button 2 label</label><input className="pt-input" value={val('hero_cta2_label')} maxLength={40} onChange={(e) => setEdit({ ...edit, hero_cta2_label: e.target.value })} /></div>
            <div className="pt-field"><label>Button 2 link</label><input className="pt-input" placeholder="/academy or https://…" value={val('hero_cta2_url')} onChange={(e) => setEdit({ ...edit, hero_cta2_url: e.target.value })} /></div>
          </div>
          <div className="pt-form__actions"><button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={saveText}>Save and publish</button></div>
        </Card>
      ) : null}

      {tab === 'behaviour' ? (
        <Card title="Slideshow behaviour">
          <div className="pt-form__grid">
            <div className="pt-field"><label htmlFor="hb-secs">Seconds per image (3 to 20)</label><input id="hb-secs" className="pt-input" type="number" min={3} max={20} value={val('secs', String(numeric(s, 'hero_interval_ms', 7000) / 1000))} onChange={(e) => setEdit({ ...edit, secs: e.target.value })} /></div>
            <div className="pt-field"><label htmlFor="hb-tr">Transition</label><select id="hb-tr" className="pt-input" value={val('hero_transition', 'fade')} onChange={(e) => setEdit({ ...edit, hero_transition: e.target.value })}><option value="fade">Fade (default)</option><option value="slow">Slow fade</option><option value="none">Instant</option></select></div>
            <div className="pt-field pt-field--wide"><label htmlFor="hb-ov">Overlay strength: {val('overlay', String(numeric(s, 'hero_overlay', 65)))} (65 is the original look)</label><input id="hb-ov" type="range" min={20} max={100} value={val('overlay', String(numeric(s, 'hero_overlay', 65)))} onChange={(e) => setEdit({ ...edit, overlay: e.target.value })} /></div>
          </div>
          <div className="pt-form__actions"><button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={saveBehaviour}>Save and publish</button></div>
        </Card>
      ) : null}

      <Card title="Device preview" actions={<div className="pt-tabs">{(['phone', 'tablet', 'desktop'] as Device[]).map((d) => (<button key={d} type="button" className={device === d ? 'is-active' : ''} onClick={() => setDevice(d)}>{d}</button>))}</div>}>
        <div className="cc-device" style={{ width: WIDTH[device] }}>
          <div className="cc-hero-pv" style={{ backgroundImage: first ? `url("${str(first, 'image_url').replace(/"/g, '')}")` : undefined, backgroundPosition: pos }}>
            <div className="cc-hero-pv__shade" style={{ opacity: overlay }} />
            <div className="cc-hero-pv__copy">
              <small>{val('hero_eyebrow')}</small>
              <b>{curLines.map((l) => `${l.pre} ${l.key}`.trim()).filter(Boolean).join(' / ') || 'Your headline appears here'}</b>
              <span>{val('hero_lede')}</span>
              <i>{val('hero_cta1_label') || 'Button'}</i>
            </div>
          </div>
        </div>
        <p className="pt-hint">The preview shows the first active image at the focus point you chose for this device. When the text option is off, the home page keeps its built-in headline.</p>
      </Card>

      {pick ? (
        <MediaPicker
          onClose={() => setPick(false)}
          onPick={(m) => {
            setPick(false);
            void run(async () => {
              await insert('hero_slides', { title: str(m, 'name').slice(0, 120), image_url: str(m, 'url'), image_alt: str(m, 'alt_text') || null, sort_order: rows.reduce((n, r) => Math.max(n, num(r, 'sort_order')), 0) + 10, is_active: true });
              return 'Image added to the slideshow.';
            });
          }}
        />
      ) : null}
      {del ? <ConfirmDialog title="Remove this image?" message="It is removed from the slideshow. The file stays in the media library." confirmLabel="Remove" danger busy={busy} onConfirm={() => void run(async () => { await remove('hero_slides', [['id', 'eq', str(del, 'id')]]); setDel(null); return 'Image removed.'; })} onCancel={() => setDel(null)} /> : null}
    </>
  );
}
