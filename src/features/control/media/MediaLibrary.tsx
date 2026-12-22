import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { ConfirmDialog, EmptyState, ErrorState, Modal, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { cleanSearch, errorMessage, remove, select, update } from '../../../lib/db';
import { slugify } from '../../../lib/format';
import { str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';
import { deleteObject, uploadFile } from '../../../lib/storage';
import { MEDIA_TYPES, pathOf, uploadMedia, validateMedia } from './mediaApi';

export default function MediaLibrary() {
  useDocTitle('Media library');
  const { access } = usePortal();
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState('');
  const [upFolder, setUpFolder] = useState('general');
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<Row | null>(null);
  const [del, setDel] = useState<{ row: Row; used: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [replacing, setReplacing] = useState<Row | null>(null);

  const search = cleanSearch(q);
  const list = useAsync(() => select('media_library', { order: { column: 'created_at', ascending: false }, limit: 120, filters: folder ? [['folder', 'eq', folder]] : [], or: search ? `name.ilike.*${search}*,alt_text.ilike.*${search}*` : undefined }), [search, folder]);
  const folders = useAsync(async () => Array.from(new Set((await select('media_library', { select: 'folder', limit: 500 })).rows.map((r) => str(r, 'folder')))).sort(), []);
  const rows = list.data?.rows ?? [];

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0 || !access) return;
    setBusy(true);
    let ok = 0;
    const problems: string[] = [];
    for (const f of Array.from(files)) {
      try {
        await uploadMedia(f, slugify(upFolder) || 'general', access.userId, '');
        ok += 1;
      } catch (e) {
        problems.push(errorMessage(e));
      }
    }
    setFlash(problems.length ? { kind: 'error', text: `${ok} uploaded. ${problems.join(' ')}` } : { kind: 'success', text: `${ok} file${ok === 1 ? '' : 's'} uploaded. Add alternative text so everyone can understand the image.` });
    if (fileRef.current) fileRef.current.value = '';
    setBusy(false);
    list.reload();
    folders.reload();
  }

  async function onReplace(files: FileList | null) {
    const target = replacing;
    const file = files?.[0];
    setReplacing(null);
    if (!target || !file) return;
    const problem = validateMedia(file);
    if (problem) return setFlash({ kind: 'error', text: problem });
    setBusy(true);
    try {
      const url = await uploadFile('site-media', file, str(target, 'folder'), true);
      await update('media_library', [['id', 'eq', str(target, 'id')]], { url, path: pathOf(url), name: file.name.slice(0, 120), mime_type: file.type, size_bytes: file.size });
      await deleteObject('site-media', str(target, 'path')).catch(() => undefined);
      setFlash({ kind: 'success', text: 'The file was replaced. Places that used the old address (slides, pages) still point at the old file, so update them if needed.' });
      list.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    }
    setBusy(false);
  }

  async function askDelete(row: Row) {
    setBusy(true);
    try {
      const url = str(row, 'url');
      const [slides, pages, sections, settings] = await Promise.all([
        select('hero_slides', { select: 'title', filters: [['image_url', 'eq', url]], limit: 5 }),
        select('website_pages', { select: 'title,draft,published', limit: 200 }),
        select('website_sections', { select: 'title,draft,published', limit: 200 }),
        select('website_settings', { select: 'key,value', limit: 200 }),
      ]);
      const used: string[] = [];
      for (const r of slides.rows) used.push(`Hero slide “${str(r, 'title')}”`);
      for (const r of [...pages.rows, ...sections.rows]) if (JSON.stringify([r.draft, r.published]).includes(url)) used.push(`Content “${str(r, 'title')}”`);
      for (const r of settings.rows) if (typeof r.value === 'string' && r.value === url) used.push(`Setting ${str(r, 'key')}`);
      setDel({ row, used });
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    }
    setBusy(false);
  }

  async function doDelete() {
    if (!del) return;
    setBusy(true);
    try {
      await deleteObject('site-media', str(del.row, 'path'));
      await remove('media_library', [['id', 'eq', str(del.row, 'id')]]);
      setFlash({ kind: 'success', text: 'The file was deleted.' });
      list.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    }
    setDel(null);
    setBusy(false);
  }

  return (
    <>
      <PageHeader
        title="Media library"
        subtitle="Images for the website. JPEG, PNG, WebP, GIF or icon files up to 8 MB. Every file is checked by the server."
        actions={
          <>
            <label className="pt-filter"><span className="pt-sr">Upload into folder</span><input className="pt-input" value={upFolder} onChange={(e) => setUpFolder(e.target.value)} placeholder="folder" aria-label="Upload into folder" /></label>
            <button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => fileRef.current?.click()}><Upload size={16} aria-hidden="true" /> {busy ? 'Working…' : 'Upload images'}</button>
            <input ref={fileRef} type="file" accept={MEDIA_TYPES.join(',')} multiple hidden onChange={(e) => void onFiles(e.target.files)} />
            <input ref={replaceRef} type="file" accept={MEDIA_TYPES.join(',')} hidden onChange={(e) => void onReplace(e.target.files)} />
          </>
        }
      />
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      <div className="pt-toolbar">
        <label className="pt-search"><span className="pt-sr">Search</span><input type="search" placeholder="Search by name or description…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="pt-filter"><span className="pt-sr">Folder</span>
          <select className="pt-input" value={folder} onChange={(e) => setFolder(e.target.value)}>
            <option value="">All folders</option>
            {(folders.data ?? []).map((f) => (<option key={f} value={f}>{f}</option>))}
          </select>
        </label>
      </div>
      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : null}
      {list.loading && !list.data ? <Skeleton rows={5} /> : rows.length === 0 ? <EmptyState title="No images found" text="Upload your first image to get started." /> : (
        <ul className="cc-mediagrid">
          {rows.map((m) => (
            <li key={str(m, 'id')}>
              <img src={str(m, 'url')} alt={str(m, 'alt_text')} loading="lazy" decoding="async" />
              <div>
                <b title={str(m, 'name')}>{str(m, 'name')}</b>
                <small>{str(m, 'folder')} · {Math.round(Number(m.size_bytes ?? 0) / 1024)} KB{str(m, 'alt_text') ? '' : ' · no alt text'}</small>
                <span>
                  <button type="button" className="pt-btn pt-btn--sm" onClick={() => setEdit(m)}>Details</button>
                  <button type="button" className="pt-btn pt-btn--sm" disabled={busy} onClick={() => { setReplacing(m); replaceRef.current?.click(); }}>Replace</button>
                  <button type="button" className="pt-iconbtn pt-iconbtn--danger" aria-label={`Delete ${str(m, 'name')}`} disabled={busy} onClick={() => void askDelete(m)}><Trash2 size={16} /></button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {edit ? <EditMedia row={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); setFlash({ kind: 'success', text: 'Saved.' }); list.reload(); folders.reload(); }} /> : null}
      {del ? (
        <ConfirmDialog
          title={del.used.length ? 'This image is in use' : 'Delete this image?'}
          message={del.used.length ? `It is used by: ${del.used.join(', ')}. Deleting it will leave those places without an image.` : 'The file is permanently removed from storage.'}
          confirmLabel="Delete anyway"
          danger
          busy={busy}
          onConfirm={() => void doDelete()}
          onCancel={() => setDel(null)}
        />
      ) : null}
    </>
  );
}

function EditMedia({ row, onClose, onSaved }: { row: Row; onClose: () => void; onSaved: () => void }) {
  const [alt, setAlt] = useState(str(row, 'alt_text'));
  const [folder, setFolder] = useState(str(row, 'folder'));
  const [name, setName] = useState(str(row, 'name'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    try {
      setBusy(true);
      await update('media_library', [['id', 'eq', str(row, 'id')]], { alt_text: alt.trim() || null, folder: slugify(folder) || 'general', name: name.trim() || str(row, 'name') });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }
  return (
    <Modal title="Image details" onClose={onClose}>
      <img className="cc-thumb" src={str(row, 'url')} alt={alt} />
      <div className="pt-form">
        <div className="pt-field"><label htmlFor="em-n">Name</label><input id="em-n" className="pt-input" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></div>
        <div className="pt-field"><label htmlFor="em-a">Alternative text</label><input id="em-a" className="pt-input" value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} /><p className="pt-hint">Describe the image for people who cannot see it.</p></div>
        <div className="pt-field"><label htmlFor="em-f">Folder</label><input id="em-f" className="pt-input" value={folder} onChange={(e) => setFolder(e.target.value)} /></div>
        <div className="pt-field"><label htmlFor="em-u">Address</label><input id="em-u" className="pt-input" readOnly value={str(row, 'url')} onFocus={(e) => e.target.select()} /></div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <div className="pt-form__actions"><button type="button" className="pt-btn" onClick={onClose}>Cancel</button><button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</button></div>
      </div>
    </Modal>
  );
}
