import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { errorMessage, select, selectOne, upsert } from '../../lib/db';
import { num, str } from '../../lib/rows';
import { MaterialLink, Paragraphs, VideoEmbed } from './StudentCommon';

export default function LessonView() {
  const { courseId = '', lessonId = '' } = useParams();
  const { access } = usePortal();
  const uid = access?.userId ?? '';
  useDocTitle('Lesson');
  const q = useAsync(async () => {
    const [lesson, modules, lessons, resources, progress] = await Promise.all([
      selectOne('lessons', { filters: [['id', 'eq', lessonId]] }),
      select('course_modules', { filters: [['course_id', 'eq', courseId], ['is_visible', 'eq', true]], order: { column: 'sort_order' }, limit: 200 }),
      select('lessons', { select: 'id,title,module_id,sort_order', filters: [['course_id', 'eq', courseId], ['is_visible', 'eq', true]], limit: 500 }),
      select('lesson_resources', { filters: [['lesson_id', 'eq', lessonId]], order: { column: 'created_at', ascending: true }, limit: 50 }),
      selectOne('lesson_progress', { filters: [['user_id', 'eq', uid], ['lesson_id', 'eq', lessonId]] }),
    ]);
    const moduleIndex = new Map(modules.rows.map((m, i) => [str(m, 'id'), i] as const));
    const ordered = [...lessons.rows].sort((a, b) => (moduleIndex.get(str(a, 'module_id')) ?? 0) - (moduleIndex.get(str(b, 'module_id')) ?? 0) || num(a, 'sort_order') - num(b, 'sort_order'));
    const at = ordered.findIndex((l) => str(l, 'id') === lessonId);
    return { lesson, resources: resources.rows, completed: progress?.completed === true, prev: at > 0 ? ordered[at - 1] : undefined, next: at >= 0 ? ordered[at + 1] : undefined };
  }, [courseId, lessonId, uid]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(done: boolean) {
    try {
      setBusy(true);
      setError(null);
      await upsert('lesson_progress', { user_id: uid, lesson_id: lessonId, completed: done }, 'user_id,lesson_id');
      q.reload();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const d = q.data;
  if (!d || !d.lesson) return <EmptyState title="Lesson not found" text="It may be hidden, or you may not be enrolled in this course." action={<Link className="pt-btn" to={`/student/learning/${courseId}`}>Back to the course</Link>} />;
  const kind = str(d.lesson, 'kind');

  return (
    <>
      <PageHeader title={str(d.lesson, 'title')} actions={<Link className="pt-btn" to={`/student/learning/${courseId}`}>Course outline</Link>} />
      <Card>
        {kind === 'video' ? (
          str(d.lesson, 'video_url') ? <VideoEmbed src={str(d.lesson, 'video_url')} title={str(d.lesson, 'title')} /> : <Notice kind="info">The video for this lesson has not been added yet.</Notice>
        ) : null}
        {kind === 'pdf' ? (
          str(d.lesson, 'file_path') ? <MaterialLink title="Open the PDF lesson" filePath={str(d.lesson, 'file_path')} /> : <Notice kind="info">The PDF for this lesson has not been added yet.</Notice>
        ) : null}
        {str(d.lesson, 'content') ? <Paragraphs text={str(d.lesson, 'content')} /> : null}
        {d.resources.length > 0 ? (
          <div className="pt-materials">
            <p className="pt-subhead">Materials for this lesson</p>
            {d.resources.map((r) => (
              <MaterialLink key={str(r, 'id')} title={str(r, 'title')} filePath={str(r, 'file_path') || undefined} externalUrl={str(r, 'external_url') || undefined} />
            ))}
          </div>
        ) : null}
        {error ? <Notice kind="error">{error}</Notice> : null}
        <div className="pt-lessonnav">
          {d.prev ? (
            <Link className="pt-btn" to={`/student/learning/${courseId}/lesson/${str(d.prev, 'id')}`}>
              <ChevronLeft size={16} aria-hidden="true" /> Previous
            </Link>
          ) : <span />}
          <button type="button" className={`pt-btn ${d.completed ? '' : 'pt-btn--primary'}`} disabled={busy} onClick={() => void toggle(!d.completed)}>
            {d.completed ? 'Completed. Undo' : 'Mark as complete'}
          </button>
          {d.next ? (
            <Link className="pt-btn" to={`/student/learning/${courseId}/lesson/${str(d.next, 'id')}`}>
              Next <ChevronRight size={16} aria-hidden="true" />
            </Link>
          ) : <span />}
        </div>
      </Card>
    </>
  );
}
