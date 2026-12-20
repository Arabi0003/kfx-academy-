import { useState } from 'react';
import { Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { countRows, errorMessage, insert, select } from '../../lib/db';
import { str } from '../../lib/rows';
import type { Row } from '../../lib/rows';
import { ContinueLink, CourseCard } from './StudentCommon';

type Tab = 'mine' | 'browse';

export default function MyLearning() {
  useDocTitle('My learning');
  const { access } = usePortal();
  const uid = access?.userId ?? '';
  const [tab, setTab] = useState<Tab>('mine');
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const q = useAsync(async () => {
    const [enr, courses] = await Promise.all([
      select('enrollments', { select: '*,course:courses(id,title,summary,level,thumbnail_url)', filters: [['user_id', 'eq', uid], ['status', 'neq', 'dropped']], order: { column: 'enrolled_at', ascending: false }, limit: 100 }),
      select('courses', { filters: [['status', 'eq', 'published']], order: { column: 'title' }, limit: 100 }),
    ]);
    const mine = await Promise.all(
      enr.rows.map(async (row) => {
        const course = (typeof row.course === 'object' && row.course !== null ? row.course : {}) as Row;
        const id = str(row, 'course_id');
        const [total, done] = await Promise.all([
          countRows('lessons', [['course_id', 'eq', id], ['is_visible', 'eq', true]]),
          countRows('lesson_progress', [['user_id', 'eq', uid], ['course_id', 'eq', id], ['completed', 'eq', true]]),
        ]);
        return { course: { ...course, id }, done, total, status: str(row, 'status') };
      }),
    );
    const enrolled = new Set(mine.map((m) => str(m.course, 'id')));
    return { mine, browse: courses.rows.filter((c) => !enrolled.has(str(c, 'id'))) };
  }, [uid]);

  async function enrol(course: Row) {
    const id = str(course, 'id');
    try {
      setBusyId(id);
      await insert('enrollments', { user_id: uid, course_id: id, status: 'active' });
      setFlash({ kind: 'success', text: `You are enrolled in ${str(course, 'title')}.` });
      setTab('mine');
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusyId(null);
    }
  }

  async function requestAccess(course: Row) {
    const id = str(course, 'id');
    try {
      setBusyId(id);
      const rows = await insert('support_tickets', { user_id: uid, subject: `Enrolment request: ${str(course, 'title')}`.slice(0, 160), category: 'enrolment', status: 'open' });
      const ticket = rows[0];
      if (ticket) await insert('support_messages', { ticket_id: str(ticket, 'id'), body: `Please enrol me in "${str(course, 'title')}".` });
      setFlash({ kind: 'success', text: 'Your request was sent. The academy will reply in Help and support.' });
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader title="My learning" subtitle="Your courses, and the courses open to you." />
      <div className="pt-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'is-active' : ''} onClick={() => setTab('mine')}>
          My courses {q.data ? `(${q.data.mine.length})` : ''}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'browse'} className={tab === 'browse' ? 'is-active' : ''} onClick={() => setTab('browse')}>
          Browse courses {q.data ? `(${q.data.browse.length})` : ''}
        </button>
      </div>
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !q.data ? (
        <Skeleton rows={6} />
      ) : q.data ? (
        tab === 'mine' ? (
          q.data.mine.length === 0 ? (
            <Card>
              <EmptyState title="You are not enrolled in a course yet" text="Open the Browse courses tab to see what is available." />
            </Card>
          ) : (
            <div className="pt-coursegrid">
              {q.data.mine.map(({ course, done, total, status }) => (
                <CourseCard key={str(course, 'id')} course={course} done={done} total={total} footer={<ContinueLink to={`/student/learning/${str(course, 'id')}`}>{status === 'completed' ? 'Review' : 'Continue'}</ContinueLink>} />
              ))}
            </div>
          )
        ) : q.data.browse.length === 0 ? (
          <Card>
            <EmptyState title="No other courses are available right now" />
          </Card>
        ) : (
          <div className="pt-coursegrid">
            {q.data.browse.map((course) => (
              <CourseCard
                key={str(course, 'id')}
                course={course}
                footer={
                  course.open_enrolment === true ? (
                    <button type="button" className="pt-btn pt-btn--primary pt-btn--sm" disabled={busyId === str(course, 'id')} onClick={() => void enrol(course)}>
                      {busyId === str(course, 'id') ? 'Enrolling…' : 'Enrol now'}
                    </button>
                  ) : (
                    <button type="button" className="pt-btn pt-btn--sm" disabled={busyId === str(course, 'id')} onClick={() => void requestAccess(course)}>
                      Request access
                    </button>
                  )
                }
              />
            ))}
          </div>
        )
      ) : null}
    </>
  );
}
