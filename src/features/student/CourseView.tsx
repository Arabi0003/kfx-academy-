import { Link, useParams } from 'react-router-dom';
import { Check, Circle } from 'lucide-react';
import { Badge, Card, EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { select, selectOne } from '../../lib/db';
import { percent } from '../../lib/format';
import { num, str } from '../../lib/rows';
import type { Row } from '../../lib/rows';
import { Paragraphs } from './StudentCommon';

export default function CourseView() {
  const { courseId = '' } = useParams();
  const { access } = usePortal();
  const uid = access?.userId ?? '';
  useDocTitle('Course');
  const q = useAsync(async () => {
    const [course, modules, lessons, progress] = await Promise.all([
      selectOne('courses', { filters: [['id', 'eq', courseId]] }),
      select('course_modules', { filters: [['course_id', 'eq', courseId], ['is_visible', 'eq', true]], order: { column: 'sort_order' }, limit: 200 }),
      select('lessons', { filters: [['course_id', 'eq', courseId], ['is_visible', 'eq', true]], order: { column: 'sort_order' }, limit: 500 }),
      select('lesson_progress', { filters: [['user_id', 'eq', uid], ['course_id', 'eq', courseId], ['completed', 'eq', true]], limit: 1000 }),
    ]);
    return { course, modules: modules.rows, lessons: lessons.rows, done: new Set(progress.rows.map((r) => str(r, 'lesson_id'))) };
  }, [courseId, uid]);

  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const d = q.data;
  if (!d || !d.course) return <EmptyState title="Course not found" text="It may not be published, or you may not be enrolled." action={<Link className="pt-btn" to="/student/learning">Back to my learning</Link>} />;

  const byModule = (m: Row) => d.lessons.filter((l) => str(l, 'module_id') === str(m, 'id')).sort((a, b) => num(a, 'sort_order') - num(b, 'sort_order'));
  const ordered = d.modules.flatMap(byModule);
  const next = ordered.find((l) => !d.done.has(str(l, 'id'))) ?? ordered[0];
  const pct = percent(d.done.size, ordered.length);

  return (
    <>
      <PageHeader
        title={str(d.course, 'title')}
        subtitle={str(d.course, 'instructor_name') ? `Instructor: ${str(d.course, 'instructor_name')}` : undefined}
        actions={
          <>
            <Link className="pt-btn" to="/student/learning">
              All courses
            </Link>
            {next ? (
              <Link className="pt-btn pt-btn--primary" to={`/student/learning/${courseId}/lesson/${str(next, 'id')}`}>
                {d.done.size === 0 ? 'Start the course' : d.done.size >= ordered.length ? 'Review' : 'Continue'}
              </Link>
            ) : null}
          </>
        }
      />
      <Card>
        {str(d.course, 'description') ? <Paragraphs text={str(d.course, 'description')} /> : null}
        <ProgressBar value={pct} label="Course progress" />
        <p className="pt-hint">
          {d.done.size} of {ordered.length} lessons completed ({pct}%)
        </p>
      </Card>
      {d.modules.length === 0 ? (
        <Card>
          <EmptyState title="No lessons have been published yet" text="You will be notified when the first lesson is added." />
        </Card>
      ) : (
        d.modules.map((m, i) => (
          <Card key={str(m, 'id')} title={`${i + 1}. ${str(m, 'title')}`}>
            {str(m, 'summary') ? <p className="pt-hint">{str(m, 'summary')}</p> : null}
            <ul className="pt-lessons">
              {byModule(m).map((l) => {
                const done = d.done.has(str(l, 'id'));
                return (
                  <li key={str(l, 'id')}>
                    <Link to={`/student/learning/${courseId}/lesson/${str(l, 'id')}`}>
                      {done ? <Check size={18} className="pt-ok" aria-label="Completed" /> : <Circle size={18} aria-label="Not completed" />}
                      <span>{str(l, 'title')}</span>
                      <Badge value={str(l, 'kind')} />
                      {num(l, 'duration_minutes') > 0 ? <small>{num(l, 'duration_minutes')} min</small> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))
      )}
    </>
  );
}
