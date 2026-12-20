import { useEffect, useId, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Badge, ConfirmDialog, EmptyState, ErrorState, Modal, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { cleanSearch, errorMessage, insert, remove, select, update } from '../../lib/db';
import type { Filter } from '../../lib/db';
import { downloadCsv, rowsToCsv } from '../../lib/csv';
import { fmtDate, fmtDateTime, toLocalInput } from '../../lib/format';
import { get, str } from '../../lib/rows';
import type { Row } from '../../lib/rows';
import { uploadFile } from '../../lib/storage';
import type { ColumnDef, FieldDef, Option, ResourceConfig, RowAction } from './resourceTypes';

type Values = Record<string, unknown>;
const PAGE = 20;

function cellText(col: ColumnDef, row: Row): string {
  const v = get(row, col.key);
  if (col.format === 'date') return fmtDate(v);
  if (col.format === 'datetime') return fmtDateTime(v);
  if (col.format === 'bool') return v === true ? 'Yes' : 'No';
  return str(row, col.key);
}

function renderCell(col: ColumnDef, row: Row) {
  if (col.render) return col.render(row);
  if (col.format === 'badge') return <Badge value={get(row, col.key)} />;
  if (col.format === 'money') return str(row, col.key);
  return cellText(col, row);
}

function initialValues(fields: FieldDef[], row: Row | null): Values {
  const out: Values = {};
  for (const f of fields) {
    const raw = row ? row[f.name] : f.defaultValue;
    if (f.type === 'checkbox') out[f.name] = raw === true;
    else if (f.type === 'datetime') out[f.name] = toLocalInput(raw);
    else if (f.type === 'json') out[f.name] = raw === undefined ? '' : JSON.stringify(raw, null, 2);
    else if (f.type === 'file') out[f.name] = typeof raw === 'string' ? raw : '';
    else out[f.name] = raw === null || raw === undefined ? '' : String(raw);
  }
  return out;
}

async function buildPayload(fields: FieldDef[], values: Values, mode: 'create' | 'edit'): Promise<Row> {
  const payload: Row = {};
  for (const f of fields) {
    if (mode === 'edit' && f.editLocked) continue;
    const v = values[f.name];
    switch (f.type) {
      case 'checkbox':
        payload[f.name] = v === true;
        break;
      case 'number': {
        const s = String(v ?? '').trim();
        payload[f.name] = s === '' ? null : Number(s);
        break;
      }
      case 'datetime': {
        const s = String(v ?? '').trim();
        payload[f.name] = s === '' ? null : new Date(s).toISOString();
        break;
      }
      case 'json': {
        const s = String(v ?? '').trim();
        if (s === '') payload[f.name] = null;
        else {
          try {
            payload[f.name] = JSON.parse(s) as unknown;
          } catch {
            throw new Error(`${f.label} must be valid JSON.`);
          }
        }
        break;
      }
      case 'file': {
        if (v instanceof File && f.file) payload[f.name] = await uploadFile(f.file.bucket, v, f.file.folder, f.file.isPublic);
        else if (typeof v === 'string' && v) payload[f.name] = v;
        else if (mode === 'edit') payload[f.name] = null;
        break;
      }
      default: {
        const s = String(v ?? '').trim();
        payload[f.name] = s === '' ? null : s;
      }
    }
  }
  return payload;
}

function FieldInput({ field, value, options, disabled, onChange }: { field: FieldDef; value: unknown; options: Option[]; disabled: boolean; onChange: (v: unknown) => void }) {
  const id = useId();
  const text = String(value instanceof File ? '' : (value ?? ''));
  const common = { id, disabled, required: field.required, placeholder: field.placeholder };
  let input;
  switch (field.type) {
    case 'textarea':
    case 'json':
      input = <textarea {...common} className="pt-input" rows={field.type === 'json' ? 6 : 5} value={text} onChange={(e) => onChange(e.target.value)} />;
      break;
    case 'select':
    case 'relation':
      input = (
        <select {...common} className="pt-input" value={text} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.required ? 'Choose…' : 'None'}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case 'checkbox':
      input = (
        <label className="pt-check">
          <input id={id} type="checkbox" disabled={disabled} checked={value === true} onChange={(e) => onChange(e.target.checked)} />
          <span>{field.hint ?? 'Yes'}</span>
        </label>
      );
      break;
    case 'file':
      input = (
        <div>
          <input id={id} type="file" className="pt-input" disabled={disabled} accept={field.file?.accept} onChange={(e) => onChange(e.target.files?.[0] ?? (typeof value === 'string' ? value : ''))} />
          {typeof value === 'string' && value ? <p className="pt-hint">Current file kept unless you choose a new one.</p> : null}
        </div>
      );
      break;
    default:
      input = (
        <input
          {...common}
          className="pt-input"
          type={field.type === 'datetime' ? 'datetime-local' : field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'url' ? 'url' : 'text'}
          min={field.min}
          step={field.step}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
  return (
    <div className={`pt-field ${field.wide || field.type === 'textarea' || field.type === 'json' ? 'pt-field--wide' : ''}`}>
      <label htmlFor={id}>
        {field.label}
        {field.required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {input}
      {field.hint && field.type !== 'checkbox' ? <p className="pt-hint">{field.hint}</p> : null}
    </div>
  );
}

export default function ResourceManager({ config }: { config: ResourceConfig }) {
  useDocTitle(config.title);
  const idColumn = config.idColumn ?? 'id';
  const pageSize = config.pageSize ?? PAGE;
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; row: Row | null } | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; message: string; label: string; danger: boolean; run: () => Promise<string | void> } | null>(null);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [lookups, setLookups] = useState<Record<string, Option[]>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebounced(search);
      setPage(0);
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const filterKey = JSON.stringify(filterValues);
  const filters = useMemo(() => {
    const list: Filter[] = [...(config.baseFilters ?? [])];
    for (const f of config.filters ?? []) {
      const v = filterValues[f.name];
      if (v) list.push([f.name, 'eq', v]);
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, config]);

  const or = useMemo(() => {
    const q = cleanSearch(debounced);
    return q ? config.searchColumns.map((c) => `${c}.ilike.*${q}*`).join(',') : undefined;
  }, [debounced, config.searchColumns]);

  const list = useAsync(
    () =>
      select(config.table, {
        select: config.select ?? '*',
        filters,
        or,
        order: config.order ?? { column: 'created_at', ascending: false },
        limit: pageSize,
        offset: page * pageSize,
        count: true,
      }),
    [config.table, filters, or, page],
  );

  // load the options for relation fields once per manager
  useEffect(() => {
    let alive = true;
    const rels = config.fields.filter((f) => f.relation);
    Promise.all(
      rels.map(async (f) => {
        const rel = f.relation;
        if (!rel) return [f.name, [] as Option[]] as const;
        const { rows } = await select(rel.table, { select: rel.select, filters: rel.filters, order: { column: rel.order ?? rel.value }, limit: 500 });
        return [f.name, rows.map((r) => ({ value: str(r, rel.value), label: rel.label(r) }))] as const;
      }),
    )
      .then((pairs) => {
        if (alive) setLookups(Object.fromEntries(pairs));
      })
      .catch(() => {
        /* the form still opens, the relation lists just stay empty */
      });
    return () => {
      alive = false;
    };
  }, [config.fields]);

  const rows = list.data?.rows ?? [];
  const total = list.data?.count ?? rows.length;
  const canEdit = config.allowEdit !== false && config.fields.length > 0;
  const canCreate = config.allowCreate !== false && config.fields.length > 0;
  const hasActionsCol = canEdit || config.allowDelete === true || (config.rowActions?.length ?? 0) > 0;

  async function runAction(action: RowAction, row: Row) {
    if (!action.run) return;
    try {
      setBusy(true);
      const message = await action.run(row);
      setFlash({ kind: 'success', text: message ?? `${action.label} done.` });
      list.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  function onAction(action: RowAction, row: Row) {
    if (action.confirm) {
      setConfirm({
        title: action.label,
        message: action.confirm,
        label: action.label,
        danger: action.tone === 'danger',
        run: async () => {
          await runAction(action, row);
        },
      });
    } else {
      void runAction(action, row);
    }
  }

  function askDelete(row: Row) {
    setConfirm({
      title: `Delete this ${config.noun}?`,
      message: 'This cannot be undone. If it is linked to other records you will be asked to archive it instead.',
      label: 'Delete',
      danger: true,
      run: async () => {
        try {
          setBusy(true);
          await remove(config.table, [[idColumn, 'eq', str(row, idColumn)]]);
          setFlash({ kind: 'success', text: `The ${config.noun} was deleted.` });
          list.reload();
        } catch (e) {
          setFlash({ kind: 'error', text: errorMessage(e) });
        } finally {
          setBusy(false);
          setConfirm(null);
        }
      },
    });
  }

  async function exportCsv() {
    try {
      setBusy(true);
      const { rows: all } = await select(config.table, { select: config.select ?? '*', filters, or, order: config.order ?? { column: 'created_at', ascending: false }, limit: 5000 });
      const cols = config.columns.map((c) => ({ key: c.key, label: c.label }));
      const byKey = new Map(config.columns.map((c) => [c.key, c] as const));
      downloadCsv(config.csvName ?? config.table, rowsToCsv(all, cols, (r, k) => {
        const col = byKey.get(k);
        return col ? cellText(col, r) : '';
      }));
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(total, page * pageSize + rows.length);

  return (
    <>
      <PageHeader
        title={config.title}
        subtitle={config.subtitle}
        actions={
          <>
            {config.renderToolbar ? config.renderToolbar(list.reload) : null}
            {config.csvName ? (
              <button type="button" className="pt-btn" onClick={() => void exportCsv()} disabled={busy}>
                <Download size={16} aria-hidden="true" /> Export CSV
              </button>
            ) : null}
            {canCreate ? (
              <button type="button" className="pt-btn pt-btn--primary" onClick={() => setModal({ mode: 'create', row: null })}>
                <Plus size={16} aria-hidden="true" /> {config.createLabel ?? `New ${config.noun}`}
              </button>
            ) : null}
          </>
        }
      />
      {config.notice}
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}

      <div className="pt-toolbar">
        <label className="pt-search">
          <Search size={16} aria-hidden="true" />
          <span className="pt-sr">Search</span>
          <input type="search" placeholder={`Search ${config.title.toLowerCase()}…`} value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        {(config.filters ?? []).map((f) => (
          <label key={f.name} className="pt-filter">
            <span className="pt-sr">{f.label}</span>
            <select
              className="pt-input"
              value={filterValues[f.name] ?? ''}
              onChange={(e) => {
                setFilterValues((prev) => ({ ...prev, [f.name]: e.target.value }));
                setPage(0);
              }}
            >
              <option value="">{f.label}: all</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="pt-card pt-card--flush">
        {list.loading && !list.data ? (
          <Skeleton rows={6} />
        ) : list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : rows.length === 0 ? (
          <EmptyState title={`No ${config.title.toLowerCase()} found`} text={debounced || filterKey !== '{}' ? 'Try a different search or filter.' : `Nothing has been added yet.`} />
        ) : (
          <div className="pt-tablewrap">
            <table className="pt-table">
              <thead>
                <tr>
                  {config.columns.map((c) => (
                    <th key={c.key} scope="col">
                      {c.label}
                    </th>
                  ))}
                  {hasActionsCol ? <th scope="col">Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={str(row, idColumn)}>
                    {config.columns.map((c) => (
                      <td key={c.key} data-label={c.label}>
                        {renderCell(c, row)}
                      </td>
                    ))}
                    {hasActionsCol ? (
                      <td data-label="Actions" className="pt-table__actions">
                        {(config.rowActions ?? [])
                          .filter((a) => (a.show ? a.show(row) : true))
                          .map((a) =>
                            a.href ? (
                              <Link key={a.label} className="pt-btn pt-btn--sm" to={a.href(row)}>
                                {a.label}
                              </Link>
                            ) : (
                              <button key={a.label} type="button" disabled={busy} className={`pt-btn pt-btn--sm ${a.tone === 'danger' ? 'pt-btn--danger-ghost' : ''}`} onClick={() => onAction(a, row)}>
                                {a.label}
                              </button>
                            ),
                          )}
                        {canEdit ? (
                          <button type="button" className="pt-iconbtn" aria-label={`Edit ${config.noun}`} onClick={() => setModal({ mode: 'edit', row })}>
                            <Pencil size={16} />
                          </button>
                        ) : null}
                        {config.allowDelete ? (
                          <button type="button" className="pt-iconbtn pt-iconbtn--danger" aria-label={`Delete ${config.noun}`} onClick={() => askDelete(row)}>
                            <Trash2 size={16} />
                          </button>
                        ) : null}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {total > 0 ? (
          <div className="pt-pager">
            <span>
              {from}-{to} of {total}
            </span>
            <div>
              <button type="button" className="pt-btn pt-btn--sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                Previous
              </button>
              <button type="button" className="pt-btn pt-btn--sm" disabled={to >= total} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {modal ? (
        <RecordForm
          config={config}
          mode={modal.mode}
          row={modal.row}
          lookups={lookups}
          onClose={() => setModal(null)}
          onSaved={(text) => {
            setModal(null);
            setFlash({ kind: 'success', text });
            list.reload();
          }}
        />
      ) : null}
      {confirm ? <ConfirmDialog title={confirm.title} message={confirm.message} confirmLabel={confirm.label} danger={confirm.danger} busy={busy} onConfirm={() => void confirm.run()} onCancel={() => setConfirm(null)} /> : null}
    </>
  );
}

function RecordForm({ config, mode, row, lookups, onClose, onSaved }: { config: ResourceConfig; mode: 'create' | 'edit'; row: Row | null; lookups: Record<string, Option[]>; onClose: () => void; onSaved: (text: string) => void }) {
  const idColumn = config.idColumn ?? 'id';
  const [values, setValues] = useState<Values>(() => initialValues(config.fields, row));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    for (const f of config.fields) {
      if (mode === 'edit' && f.editLocked) continue;
      const v = values[f.name];
      const empty = v === undefined || v === null || v === '';
      if (f.required && f.type !== 'checkbox' && empty) {
        setError(`${f.label} is required.`);
        return;
      }
      if (f.type === 'number' && String(v ?? '') !== '' && !Number.isFinite(Number(v))) {
        setError(`${f.label} must be a number.`);
        return;
      }
    }
    try {
      setSaving(true);
      let payload = await buildPayload(config.fields, values, mode);
      if (config.beforeSave) payload = config.beforeSave(payload, mode);
      if (mode === 'create') await insert(config.table, payload);
      else await update(config.table, [[idColumn, 'eq', str(row, idColumn)]], payload);
      onSaved(mode === 'create' ? `The ${config.noun} was created.` : `The ${config.noun} was saved.`);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={mode === 'create' ? (config.createLabel ?? `New ${config.noun}`) : `Edit ${config.noun}`} onClose={onClose} wide>
      <form className="pt-form" onSubmit={(e) => void submit(e)} noValidate>
        <div className="pt-form__grid">
          {config.fields.map((f) => (
            <FieldInput
              key={f.name}
              field={f}
              value={values[f.name]}
              options={f.options ?? lookups[f.name] ?? []}
              disabled={saving || (mode === 'edit' && f.editLocked === true)}
              onChange={(v) => setValues((prev) => ({ ...prev, [f.name]: v }))}
            />
          ))}
        </div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <div className="pt-form__actions">
          <button type="button" className="pt-btn" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="pt-btn pt-btn--primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
