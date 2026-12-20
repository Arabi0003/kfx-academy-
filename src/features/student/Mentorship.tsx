import { useState } from 'react';
import { Badge, Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { errorMessage, insert, select } from '../../lib/db';
import { fmtDate, fmtDateTime } from '../../lib/format';
import { str } from '../../lib/rows';
import { MaterialLink } from './StudentCommon';

export default function Mentorship() {
  useDocTitle('My mentorship');
  const { access } = usePortal();
  const uid = access?.userId ?? '';
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const q = useAsync(async () => {
    const [mine, open, sessions, resources] = await Promise.all([
      select('mentorship_enrollments', { select: '*,programme:mentorship_programmes(title,description,mentor_name,starts_on,ends_on)', filters: [['user_id', 'eq', uid]], order: { column: 'created_at', ascending: false }, limit: 50 }),
      select('mentorship_programmes', { filters: [['status', 'eq', 'open']], order: { column: 'title' }, limit: 50 }),
      select('mentorship_sessions', { select: '*,programme:mentorship_programmes(title)', filters: [['is_published', 'eq', true], ['starts_at', 'gte', new Date().toISOString()]], order: { column: 'starts_at', ascending: true }, limit: 20 }),
      select('mentorship_resources', { select: '*,programme:mentorship_programmes(title)', order: { column: 'created_at', ascending: false }, limit: 30 }),
    ]);
    const joined = new Set(mine.rows.map((m) => str(m, 'programme_id')));
    return { mine: mine.rows, open: open.rows.filter((p) => !joined.has(str(p, 'id'))), sessions: sessions.rows, resources: resources.rows };
  }, [uid]);

  async function apply(programmeId: string) {
    try {
      setBusy(programmeId);
      await insert('mentorship_enrollments', { programme_id: programmeId, user_id: uid, status: 'pending' });
      setFlash({ kind: 'success', text: 'Your application was sent. You will be notified when it is reviewed.' });
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="My mentorship" subtitle="Your programmes, sessions and resources." />
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !q.data ? (
        <Skeleton rows={6} />
      ) : q.data ? (
        <>
          <Card title="My programmes">
            {q.data.mine.length === 0 ? (
              <EmptyState title="You are not in a mentorship programme yet" text="Apply to an open programme below." />
            ) : (
              <ul className="pt-list pt-list--spaced">
                {q.data.mine.map((m) => (
                  <li key={str(m, 'id')}>
                    <div className="pt-grow">
                      <b>{str(m, 'programme.title')}</b>
                      <small>{[str(m, 'programme.mentor_name') ? `Mentor: ${str(m, 'programme.mentor_name')}` : '', str(m, 'programme.starts_on') ? `Starts ${fmtDate(str(m, 'programme.starts_on'))}` : ''].filter(Boolean).join(' · ')}</small>
                      {str(m, 'programme.description') ? <p className="pt-hint">{str(m, 'programme.description')}</p> : null}
                    </div>
                    <Badge value={str(m, 'status')} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <div className="pt-twocol">
            <Card title="Upcoming sessions">
              {q.data.sessions.length === 0 ? (
                <EmptyState title="No sessions scheduled" />
              ) : (
                <ul className="pt-list pt-list--spaced">
                  {q.data.sessions.map((s) => (
                    <li key={str(s, 'id')}>
                      <div className="pt-grow">
                        <b>{str(s, 'title')}</b>
                        <small>
                          {str(s, 'programme.title')} · {fmtDateTime(s.starts_at)} · {str(s, 'duration_minutes')} min
                        </small>
                      </div>
                      {str(s, 'meeting_url') ? <MaterialLink title="Join" externalUrl={str(s, 'meeting_url')} /> : null}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Mentorship resources">
              {q.data.resources.length === 0 ? (
                <EmptyState title="No resources yet" />
              ) : (
                <ul className="pt-list">
                  {q.data.resources.map((r) => (
                    <li key={str(r, 'id')}>
                      <span>
                        <b>{str(r, 'title')}</b>
                        <small>{str(r, 'programme.title')}</small>
                      </span>
                      <MaterialLink title="Open" filePath={str(r, 'file_path') || undefined} externalUrl={str(r, 'external_url') || undefined} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          {q.data.open.length > 0 ? (
            <Card title="Programmes open for applications">
              <ul className="pt-list pt-list--spaced">
                {q.data.open.map((p) => (
                  <li key={str(p, 'id')}>
                    <div className="pt-grow">
                      <b>{str(p, 'title')}</b>
                      <small>{str(p, 'description').slice(0, 140)}</small>
                    </div>
                    <button type="button" className="pt-btn pt-btn--primary pt-btn--sm" disabled={busy === str(p, 'id')} onClick={() => void apply(str(p, 'id'))}>
                      {busy === str(p, 'id') ? 'Sending…' : 'Apply'}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </>
      ) : null}
    </>
  );
}
