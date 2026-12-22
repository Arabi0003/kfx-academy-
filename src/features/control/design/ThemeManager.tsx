import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Badge, Card, ConfirmDialog, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { errorMessage, insert, remove, rpc, select, update } from '../../../lib/db';
import { fmtDateTime } from '../../../lib/format';
import { str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';
import { COLOR_KEYS, FONT_STACKS, NUMBER_LIMITS, checkTokens, normalizeTokens, themeVars } from '../../../lib/themeEngine';
import type { ColorKey, ThemeTokens } from '../../../lib/themeEngine';

function Preview({ t }: { t: ThemeTokens }) {
  const style = { ...themeVars(t), fontSize: `${t.typography.base_size}px`, lineHeight: String(t.typography.line_height) } as unknown as CSSProperties;
  return (
    <div className="cc-pv" style={style} aria-label="Live preview of this theme">
      <div className="cc-pv__nav" style={{ background: t.colors.header_bg }}>
        <b>KFX ELITE</b>
        <span>Home</span><span>Academy</span><span>Community</span>
        <i>Login</i>
      </div>
      <div className="cc-pv__hero">
        <p style={{ color: t.colors.secondary }}>TRADE. LEARN. GROW.</p>
        <h3 style={{ fontWeight: t.typography.heading_weight, letterSpacing: `${t.typography.letter_spacing}em` }}>Build a disciplined trading mindset</h3>
        <p>Structured education, mentorship and a serious community.</p>
        <div>
          <button type="button" tabIndex={-1} style={{ background: t.colors.accent, color: t.colors.button_text }}>Join the academy</button>
          <button type="button" tabIndex={-1} style={{ background: 'transparent', color: t.colors.heading, border: `1px solid ${t.colors.primary}` }}>Learn more</button>
        </div>
      </div>
      <div className="cc-pv__cards" style={{ padding: `${Math.min(24, t.layout.section_space * 4)}px 14px` }}>
        {['Education', 'Mentorship', 'Signals'].map((x) => (
          <div key={x} className="cc-pv__card" style={{ background: t.colors.card, borderColor: t.colors.border, borderRadius: `${Math.round(18 * t.layout.radius)}px`, boxShadow: `0 10px 24px rgba(0,0,0,${t.layout.shadow / 100})` }}>
            <b style={{ color: t.colors.heading }}>{x}</b>
            <span style={{ color: t.colors.text }}>Clear, practical lessons.</span>
            <em style={{ color: t.colors.accent }}>Read more</em>
          </div>
        ))}
      </div>
      <div className="cc-pv__foot" style={{ background: t.colors.footer_bg, color: t.colors.muted }}>© KFX Elite Trading Academy</div>
    </div>
  );
}

export default function ThemeManager() {
  useDocTitle('Design and themes');
  const list = useAsync(() => select('website_themes', { order: { column: 'created_at', ascending: true }, limit: 50 }), []);
  const [selId, setSelId] = useState<string | null>(null);
  const [work, setWork] = useState<ThemeTokens | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [newName, setNewName] = useState('');
  const [confirm, setConfirm] = useState<null | { kind: 'publish' | 'delete' | 'default' | 'rollback'; version?: number }>(null);

  const themes = list.data?.rows ?? [];
  const active = themes.find((t) => t.is_active === true);
  const sel: Row | undefined = themes.find((t) => str(t, 'id') === selId) ?? active ?? themes[0];
  const selectedId = sel ? str(sel, 'id') : '';
  const revs = useAsync(async () => (selectedId ? (await select('content_revisions', { filters: [['entity', 'eq', 'theme'], ['entity_id', 'eq', selectedId]], order: { column: 'version', ascending: false }, limit: 15 })).rows : ([] as Row[])), [selectedId]);

  if (list.loading && !list.data) return <Skeleton rows={8} />;
  if (list.error) return <ErrorState message={list.error} onRetry={list.reload} />;
  if (!sel) return <EmptyState title="No themes found" text="Run kfx_control_center.sql to create the built-in themes." />;

  const t = work ?? normalizeTokens(sel.draft);
  const dirty = work !== null && JSON.stringify(work) !== JSON.stringify(normalizeTokens(sel.draft));
  const check = checkTokens(t);
  const setColor = (k: ColorKey, v: string) => setWork({ ...t, colors: { ...t.colors, [k]: v } });
  const setTypo = (k: keyof ThemeTokens['typography'], v: string | number) => setWork({ ...t, typography: { ...t.typography, [k]: v } });
  const setLay = (k: keyof ThemeTokens['layout'], v: number) => setWork({ ...t, layout: { ...t.layout, [k]: v } });
  const choose = (id: string) => { setSelId(id); setWork(null); };

  async function saveDraft(): Promise<boolean> {
    try {
      await update('website_themes', [['id', 'eq', selectedId]], { draft: t });
      return true;
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
      return false;
    }
  }

  async function run(fn: () => Promise<string>) {
    setBusy(true);
    try {
      setFlash({ kind: 'success', text: await fn() });
      setWork(null);
      list.reload();
      revs.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  const doConfirm = () => {
    if (!confirm) return;
    if (confirm.kind === 'publish') void run(async () => {
      if (check.errors.length > 0) throw new Error(check.errors[0]);
      if (!(await saveDraft())) throw new Error('The draft could not be saved.');
      const v = await rpc<number>('kfx_publish_content', { p_entity: 'theme', p_id: selectedId, p_note: null });
      return `Theme published as version ${v}. The public website uses it now.`;
    });
    else if (confirm.kind === 'default') void run(async () => { await rpc('kfx_deactivate_theme'); return 'The public website is back to its built-in look.'; });
    else if (confirm.kind === 'delete') void run(async () => { await remove('website_themes', [['id', 'eq', selectedId]]); setSelId(null); return 'The theme was deleted.'; });
    else void run(async () => { const v = await rpc<number>('kfx_rollback_content', { p_entity: 'theme', p_id: selectedId, p_version: confirm.version ?? 0 }); return `Rolled back. Live as version ${v}.`; });
  };

  const groups = Array.from(new Set(COLOR_KEYS.map((c) => c.group)));
  const num = (group: 'typography' | 'layout', key: string) => {
    const lim = NUMBER_LIMITS[key];
    if (!lim) return null;
    const value = (t[group] as unknown as Record<string, number>)[key] ?? lim.min;
    return (
      <div className="pt-field" key={key}>
        <label htmlFor={`n-${key}`}>{lim.label}: <b>{value}{lim.unit}</b></label>
        <input id={`n-${key}`} type="range" min={lim.min} max={lim.max} step={lim.step} value={value} onChange={(e) => (group === 'layout' ? setLay(key as keyof ThemeTokens['layout'], Number(e.target.value)) : setTypo(key as keyof ThemeTokens['typography'], Number(e.target.value)))} />
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="Design and themes"
        subtitle="Change colours, fonts and layout with a live preview. Nothing reaches visitors until you publish."
        actions={
          <>
            <button type="button" className="pt-btn" disabled={busy || !active} onClick={() => setConfirm({ kind: 'default' })}>Use built-in look</button>
            <button type="button" className="pt-btn" disabled={busy || !dirty} onClick={() => void run(async () => ((await saveDraft()) ? 'Draft saved.' : 'Not saved.'))}>Save draft</button>
            <button type="button" className="pt-btn pt-btn--primary" disabled={busy || check.errors.length > 0} onClick={() => setConfirm({ kind: 'publish' })}>Publish theme</button>
          </>
        }
      />
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      <div className="cc-themes" role="tablist" aria-label="Themes">
        {themes.map((x) => (
          <button key={str(x, 'id')} type="button" role="tab" aria-selected={str(x, 'id') === selectedId} className={str(x, 'id') === selectedId ? 'is-on' : ''} onClick={() => choose(str(x, 'id'))}>
            {str(x, 'name')} {x.is_active === true ? <Badge value="active" /> : null}
          </button>
        ))}
      </div>
      <p className="pt-hint">{active ? `Live theme: ${str(active, 'name')}.` : 'No theme is live. The public website uses the look it was built with.'} The White preset works best together with the white-theme update.</p>
      {check.errors.map((m) => (<Notice key={m} kind="error">{m}</Notice>))}
      {check.warnings.map((m) => (<Notice key={m} kind="info">{m}</Notice>))}

      <div className="cc-twopane">
        <div>
          {groups.map((g) => (
            <Card key={g} title={g}>
              <div className="cc-colors">
                {COLOR_KEYS.filter((c) => c.group === g).map((c) => (
                  <div key={c.key} className="cc-color">
                    <label htmlFor={`c-${c.key}`}>{c.label}</label>
                    <div>
                      <input id={`c-${c.key}`} type="color" value={t.colors[c.key]} onChange={(e) => setColor(c.key, e.target.value)} />
                      <input className="pt-input" aria-label={`${c.label} hex value`} key={t.colors[c.key]} defaultValue={t.colors[c.key]} maxLength={7} onBlur={(e) => { if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) setColor(c.key, e.target.value.toLowerCase()); }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
          <Card title="Typography">
            <div className="pt-form__grid">
              <div className="pt-field"><label htmlFor="f1">Body font</label><select id="f1" className="pt-input" value={t.typography.font_sans} onChange={(e) => setTypo('font_sans', e.target.value)}>{Object.entries(FONT_STACKS).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}</select></div>
              <div className="pt-field"><label htmlFor="f2">Brand font</label><select id="f2" className="pt-input" value={t.typography.font_brand} onChange={(e) => setTypo('font_brand', e.target.value)}>{Object.entries(FONT_STACKS).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}</select></div>
              {['base_size', 'line_height', 'heading_weight', 'letter_spacing'].map((k) => num('typography', k))}
            </div>
          </Card>
          <Card title="Layout">
            <div className="pt-form__grid">{['container', 'radius', 'section_space', 'glass_blur', 'glass_opacity', 'shadow', 'header_opacity'].map((k) => num('layout', k))}</div>
          </Card>
        </div>
        <div className="cc-sticky">
          <Card title="Live preview"><Preview t={t} /></Card>
          <Card title="Version history">
            {(revs.data ?? []).length === 0 ? <EmptyState title="Not published yet" /> : (
              <ul className="pt-list">
                {(revs.data ?? []).map((r) => (
                  <li key={str(r, 'id')}>
                    <span><b>Version {str(r, 'version')}</b><small>{fmtDateTime(r.created_at)}</small></span>
                    <button type="button" className="pt-btn pt-btn--sm" disabled={busy} onClick={() => setConfirm({ kind: 'rollback', version: Number(r.version) })}>Roll back</button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Custom themes">
            <div className="pt-assign">
              <input className="pt-input" placeholder="Name for a new custom theme" value={newName} maxLength={60} onChange={(e) => setNewName(e.target.value)} aria-label="Custom theme name" />
              <button type="button" className="pt-btn" disabled={busy || newName.trim().length < 2} onClick={() => void run(async () => { await insert('website_themes', { name: newName.trim(), is_preset: false, draft: t, tokens: t }); setNewName(''); return 'Custom theme created from the current settings.'; })}>Create from these settings</button>
            </div>
            {sel.is_preset === true || sel.is_active === true ? null : (
              <button type="button" className="pt-btn pt-btn--danger-ghost" disabled={busy} onClick={() => setConfirm({ kind: 'delete' })}>Delete this theme</button>
            )}
          </Card>
        </div>
      </div>
      {confirm ? (
        <ConfirmDialog
          title={confirm.kind === 'publish' ? 'Publish this theme?' : confirm.kind === 'default' ? 'Return to the built-in look?' : confirm.kind === 'delete' ? 'Delete this theme?' : `Roll back to version ${confirm.version}?`}
          message={confirm.kind === 'publish' ? 'Every visitor sees it immediately. The values were validated, so an invalid setting cannot break the site.' : confirm.kind === 'default' ? 'The public site stops using any saved theme and shows its original design.' : confirm.kind === 'delete' ? 'This cannot be undone.' : 'The earlier version becomes live immediately.'}
          confirmLabel="Confirm"
          danger={confirm.kind === 'delete'}
          busy={busy}
          onConfirm={doConfirm}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}
