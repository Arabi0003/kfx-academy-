import { Link } from 'react-router-dom';
import { Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton, StatCard } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { countRows, select } from '../../lib/db';
import { fmtDate, fmtDateTime, percent } from '../../lib/format';
import { str } from '../../lib/rows';
import type { Row } from '../../lib/rows';
import { ContinueLink, CourseCard, MaterialLink } from './StudentCommon';

interface Data {
  courses: Array<{ course: Row; done: number; total: number }>;
  completed: number;
  announcements: Row[];
  sessions: Row[];
  materials: Row[];
  unread: Row[];
}

export default function StudentDashboard() {
  useDocTitle('My dashboard');
  const { access } = usePortal();
  const uid = access?.userId ?? '';
  const active = access?.status === 'active' || (access?.roles ?? []).some((r) => r !== 'student');

  const q = useAsync<Data>(async () => {
    if (!active) return { courses: [], completed: 0, announcements: [], sessions: [], materials: [], unread: [] };
    const [enr, completed, announcements, sessions, materials, unread] = await Promise.all([
      select('enrollments', { select: '*,course:courses(id,title,summary,level,thumbnail_url)', filters: [['user_id', 'eq', uid], ['status', 'neq', 'dropped']], order: { column: 'enrolled_at', ascending: false }, limit: 12 }),
      countRows('lesson_progress', [['user_id', 'eq', uid], ['completed', 'eq', true]]),
      select('announcements', { filters: [['is_published', 'eq', true]], order: { column: 'created_at', ascending: false }, limit: 3 }),
      select('mentorship_sessions', { select: '*,programme:mentorship_programmes(title)', filters: [['is_published', 'eq', true], ['starts_at', 'gte', new Date().toISOString()]], order: { column: 'starts_at', ascending: true }, limit: 3 }),
      select('lesson_resources', { select: '*,lesson:lessons(title),course:courses(title)', order: { column: 'created_at', ascending: false }, limit: 4 }),
      select('notifications', { filters: [['user_id', 'eq', uid], ['read_at', 'is', null]], order: { column: 'created_at', ascending: false }, limit: 5 }),
    ]);
    const courses = await Promise.all(
      enr.rows.map(async (row) => {
        const course = (typeof row.course === 'object' && row.course !== null ? row.course : {}) as Row;
        const id = str(row, 'course_id');
        const [total, done] = await Promise.all([
          countRows('lessons', [['course_id', 'eq', id], ['is_visible', 'eq', true]]),
          countRows('lesson_progress', [['user_id', 'eq', uid], ['course_id', 'eq', id], ['completed', 'eq', true]]),
        ]);
        return { course: { ...course, id }, done, total };
      }),
    );
    return { courses, completed, announcements: announcements.rows, sessions: sessions.rows, materials: materials.rows, unread: unread.rows };
  }, [uid, active]);

  const d = q.data;
  const doneAll = d?.courses.reduce((n, c) => n + c.done, 0) ?? 0;
  const totalAll = d?.courses.reduce((n, c) => n + c.total, 0) ?? 0;

  return (
    <>
      <PageHeader title={`Welcome${access?.fullName ? `, ${access.fullName.split(' ')[0]}` : ''}`} subtitle="Pick up where you left off." />
      {!active ? <Notice kind="info">Your application is being reviewed. Your learning dashboard opens as soon as an administrator approves your account.</Notice> : null}
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !d ? (
        <Skeleton rows={5} />
      ) : d ? (
        <>
          <div className="pt-statgrid">
            <StatCard label="Enrolled courses" value={d.courses.length} tone="blue" />
            <StatCard label="Completed lessons" value={d.completed} tone="green" />
            <StatCard label="Overall progress" value={`${percent(doneAll, totalAll)}%`} tone="gold" />
            <StatCard label="Upcoming sessions" value={d.sessions.length} />
          </div>

          <Card title="My courses" actions={<Link to="/student/learning">All courses</Link>}>
            {d.courses.length === 0 ? (
              <EmptyState title="You are not enrolled in a course yet" text="Browse the courses open to you." action={<Link className="pt-btn pt-btn--primary" to="/student/learning">Browse courses</Link>} />
            ) : (
              <div className="pt-coursegrid">
                {d.courses.map(({ course, done, total }) => (
                  <CourseCard key={str(course, 'id')} course={course} done={done} total={total} footer={<ContinueLink to={`/student/learning/${str(course, 'id')}`}>Continue</ContinueLink>} />
                ))}
              </div>
            )}
          </Card>

          <div className="pt-twocol">
            <Card title="Upcoming mentorship sessions" actions={<Link to="/student/mentorship">Mentorship</Link>}>
              {d.sessions.length === 0 ? (
                <EmptyState title="No sessions scheduled" />
              ) : (
                <ul className="pt-list">
                  {d.sessions.map((s) => (
                    <li key={str(s, 'id')}>
                      <span>
                        <b>{str(s, 'title')}</b>
                        <small>{str(s, 'programme.title')}</small>
                      </span>
                      <span>{fmtDateTime(s.starts_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Recent announcements" actions={<Link to="/student/community">Community</Link>}>
              {d.announcements.length === 0 ? (
                <EmptyState title="No announcements yet" />
              ) : (
                <ul className="pt-list">
                  {d.announcements.map((a) => (
                    <li key={str(a, 'id')}>
                      <span>
                        <b>{str(a, 'title')}</b>
                        <small>{str(a, 'body').slice(0, 90)}</small>
                      </span>
                      <span>{fmtDate(a.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="pt-twocol">
            <Card title="New learning materials">
              {d.materials.length === 0 ? (
                <EmptyState title="Nothing new yet" />
              ) : (
                <ul className="pt-list">
                  {d.materials.map((m) => (
                    <li key={str(m, 'id')}>
                      <span>
                        <b>{str(m, 'title')}</b>
                        <small>{str(m, 'course.title')}</small>
                      </span>
                      <MaterialLink title="Open" filePath={str(m, 'file_path') || undefined} externalUrl={str(m, 'external_url') || undefined} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Unread notifications" actions={<Link to="/student/notifications">All notifications</Link>}>
              {d.unread.length === 0 ? (
                <EmptyState title="You are all caught up" />
              ) : (
                <ul className="pt-list">
                  {d.unread.map((n) => (
                    <li key={str(n, 'id')}>
                      <span>
                        <b>{str(n, 'title')}</b>
                        <small>{str(n, 'body').slice(0, 90)}</small>
                      </span>
                      <span>{fmtDate(n.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </>
  );
}
