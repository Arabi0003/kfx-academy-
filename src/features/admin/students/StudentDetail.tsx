import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Card, EmptyState, ErrorState, Notice, PageHeader, ProgressBar, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { countRows, errorMessage, insert, remove, select, selectOne, update } from '../../../lib/db';
import { fmtDate, fmtDateTime, percent } from '../../../lib/format';
import { str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';

interface Detail {
  profile: Row | null;
  enrolments: Array<{ row: Row; done: number; total: number }>;
  history: Row[];
  mentorship: Row[];
  attendance: Row[];
  courses: Row[];
  programmes: Row[];
  sessions: Row[];
}

async function load(id: string): Promise<Detail> {
  const [profile, enr, history, mentorship, attendance, courses, programmes, sessions] = await Promise.all([
    selectOne('profiles', { filters: [['id', 'eq', id]] }),
    select('enrollments', { select: '*,course:courses(title)', filters: [['user_id', 'eq', id]], order: { column: 'enrolled_at', ascending: false } }),
    select('lesson_progress', { select: '*,lesson:lessons(title,course:courses(title))', filters: [['user_id', 'eq', id], ['completed', 'eq', true]], order: { column: 'completed_at', ascending: false }, limit: 50 }),
    select('mentorship_enrollments', { select: '*,programme:mentorship_programmes(title)', filters: [['user_id', 'eq', id]] }),
    select('session_attendance', { select: '*,session:mentorship_sessions(title,starts_at)', filters: [['user_id', 'eq', id]], limit: 50 }),
    select('courses', { select: 'id,title', filters: [['status', 'eq', 'published']], order: { column: 'title' }, limit: 300 }),
    select('mentorship_programmes', { select: 'id,title', filters: [['status', 'in', ['open', 'active']]], order: { column: 'title' }, limit: 100 }),
    select('user_sessions', { filters: [['user_id', 'eq', id]], order: { column: 'created_at', ascending: false }, limit: 10 }).catch(() => ({ rows: [] as Row[], count: null })),
  ]);
  const enrolments = await Promise.all(
    enr.rows.map(async (row) => {
      const courseId = str(row, 'course_id');
      const [total, done] = await Promise.all([
        countRows('lessons', [['course_id', 'eq', courseId], ['is_visible', 'eq', true]]),
        countRows('lesson_progress', [['user_id', 'eq', id], ['course_id', 'eq', courseId], ['completed', 'eq', true]]),
      ]);
      return { row, done, total };
    }),
  );
  return { profile, enrolments, history: history.rows, mentorship: mentorship.rows, attendance: attendance.rows, courses: courses.rows, programmes: programmes.rows, sessions: sessions.rows };
}

export default function StudentDetail({ basePath = '/admin' }: { basePath?: string }) {
  const { id = '' } = useParams();
  useDocTitle('Student profile');
  const q = useAsync(() => load(id), [id]);
  const [course, setCourse] = useState('');
  const [programme, setProgramme] = useState('');
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function act(work: () => Promise<void>, done: string) {
    try {
      setBusy(true);
      await work();
      setFlash({ kind: 'success', text: done });
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const d = q.data;
  if (!d || !d.profile) return <EmptyState title="Student not found" action={<Link className="pt-btn" to={`${basePath}/students`}>Back to students</Link>} />;
  const p = d.profile;
  const enrolledIds = new Set(d.enrolments.map((e) => str(e.row, 'course_id')));
  const joinedIds = new Set(d.mentorship.map((m) => str(m, 'programme_id')));
  const status = str(p, 'status');

  return (
    <>
      <PageHeader
        title={str(p, 'full_name') || 'Student'}
        subtitle={str(p, 'email')}
        actions={
          <>
            <Link className="pt-btn" to={`${basePath}/students`}>
              All students
            </Link>
            {status === 'active' ? (
              <button type="button" className="pt-btn pt-btn--danger" disabled={busy} onClick={() => void act(() => update('profiles', [['id', 'eq', id]], { status: 'suspended' }).then(() => undefined), 'The account was deactivated.')}>
                Deactivate
              </button>
            ) : (
              <button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => void act(() => update('profiles', [['id', 'eq', id]], { status: 'active' }).then(() => undefined), 'The account is now active.')}>
                Activate
              </button>
            )}
          </>
        }
      />
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}

      <div className="pt-twocol">
        <Card title="Profile">
          <dl className="pt-dl">
            <dt>Status</dt>
            <dd>
              <Badge value={status} />
            </dd>
            <dt>Phone</dt>
            <dd>{str(p, 'phone') || '-'}</dd>
            <dt>Registered</dt>
            <dd>{fmtDate(p.created_at)}</dd>
            <dt>Community access</dt>
            <dd>{p.community_access === true ? 'Yes' : 'No'}</dd>
          </dl>
        </Card>
        <Card title="Assign">
          <div className="pt-assign">
            <select className="pt-input" value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Course to assign">
              <option value="">Choose a course…</option>
              {d.courses.filter((c) => !enrolledIds.has(str(c, 'id'))).map((c) => (
                <option key={str(c, 'id')} value={str(c, 'id')}>
                  {str(c, 'title')}
                </option>
              ))}
            </select>
            <button type="button" className="pt-btn pt-btn--primary" disabled={!course || busy} onClick={() => void act(async () => { await insert('enrollments', { user_id: id, course_id: course }); setCourse(''); }, 'The student was assigned to the course.')}>
              Assign course
            </button>
          </div>
          <div className="pt-assign">
            <select className="pt-input" value={programme} onChange={(e) => setProgramme(e.target.value)} aria-label="Mentorship programme to assign">
              <option value="">Choose a mentorship programme…</option>
              {d.programmes.filter((m) => !joinedIds.has(str(m, 'id'))).map((m) => (
                <option key={str(m, 'id')} value={str(m, 'id')}>
                  {str(m, 'title')}
                </option>
              ))}
            </select>
            <button type="button" className="pt-btn pt-btn--primary" disabled={!programme || busy} onClick={() => void act(async () => { await insert('mentorship_enrollments', { programme_id: programme, user_id: id, status: 'approved' }); setProgramme(''); }, 'The student was added to the programme.')}>
              Assign mentorship
            </button>
          </div>
        </Card>
      </div>

      <Card title="Courses and progress">
        {d.enrolments.length === 0 ? (
          <EmptyState title="Not enrolled in any course yet" />
        ) : (
          <ul className="pt-list pt-list--spaced">
            {d.enrolments.map(({ row, done, total }) => (
              <li key={str(row, 'id')}>
                <div className="pt-grow">
                  <b>{str(row, 'course.title')}</b>
                  <small>
                    {done} of {total} lessons · <Badge value={str(row, 'status')} />
                  </small>
                  <ProgressBar value={percent(done, total)} label={`${str(row, 'course.title')} progress`} />
                </div>
                <button type="button" className="pt-btn pt-btn--sm pt-btn--danger-ghost" disabled={busy} onClick={() => void act(() => remove('enrollments', [['id', 'eq', str(row, 'id')]]), 'The enrolment was removed.')}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="pt-twocol">
        <Card title="Learning history">
          {d.history.length === 0 ? (
            <EmptyState title="No completed lessons yet" />
          ) : (
            <ul className="pt-list">
              {d.history.map((h) => (
                <li key={str(h, 'id')}>
                  <span>
                    <b>{str(h, 'lesson.title')}</b>
                    <small>{str(h, 'lesson.course.title')}</small>
                  </span>
                  <span>{fmtDate(h.completed_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Mentorship and attendance">
          {d.mentorship.length === 0 && d.attendance.length === 0 ? (
            <EmptyState title="No mentorship activity yet" />
          ) : (
            <ul className="pt-list">
              {d.mentorship.map((m) => (
                <li key={str(m, 'id')}>
                  <b>{str(m, 'programme.title')}</b>
                  <Badge value={str(m, 'status')} />
                </li>
              ))}
              {d.attendance.map((a) => (
                <li key={str(a, 'id')}>
                  <span>
                    <b>{str(a, 'session.title')}</b>
                    <small>{fmtDateTime(get2(a))}</small>
                  </span>
                  <Badge value={a.attended === true ? 'yes' : 'no'} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card title="Login history">
        {d.sessions.length === 0 ? (
          <EmptyState title="No sign-ins recorded yet" text="Sign-ins are recorded from the moment the control centre is installed." />
        ) : (
          <ul className="pt-list">
            {d.sessions.map((x) => (
              <li key={str(x, 'id')}>
                <span>
                  <b>{fmtDateTime(x.created_at)}</b>
                  <small>{str(x, 'ip') || 'address not recorded'} · {str(x, 'user_agent').slice(0, 70)}</small>
                </span>
                <span>{x.revoked_at ? 'Signed out remotely' : 'Last active ' + fmtDateTime(x.last_seen_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function get2(row: Row): unknown {
  const s = row.session;
  return typeof s === 'object' && s !== null ? (s as Row).starts_at : undefined;
}
