import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Card, Disclaimer, EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { select, selectOne } from '../../lib/db';
import { fmtDate } from '../../lib/format';
import { str } from '../../lib/rows';
import { MaterialLink, Paragraphs } from './StudentCommon';

const CATEGORIES = ['Forex', 'Gold', 'Indices', 'Crypto', 'Education', 'Market update'];

export default function Education() {
  useDocTitle('Trading education');
  const [category, setCategory] = useState('');
  const q = useAsync(async () => {
    const [analyses, videos, downloads] = await Promise.all([
      select('market_analyses', { select: 'id,title,category,summary,image_url,published_at,featured', filters: [['status', 'eq', 'published']], order: { column: 'published_at', ascending: false }, limit: 60 }),
      select('lessons', { select: 'id,title,course_id,course:courses(title)', filters: [['kind', 'eq', 'video'], ['is_visible', 'eq', true]], order: { column: 'created_at', ascending: false }, limit: 8 }),
      select('lesson_resources', { select: '*,course:courses(title)', order: { column: 'created_at', ascending: false }, limit: 10 }),
    ]);
    return { analyses: analyses.rows, videos: videos.rows, downloads: downloads.rows };
  }, []);

  const shown = (q.data?.analyses ?? []).filter((a) => !category || str(a, 'category') === category);

  return (
    <>
      <PageHeader title="Trading education" subtitle="Market analysis, learning videos and downloads from your courses." />
      <Disclaimer />
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !q.data ? (
        <Skeleton rows={6} />
      ) : q.data ? (
        <>
          <div className="pt-chips" role="group" aria-label="Filter by category">
            <button type="button" className={category === '' ? 'is-active' : ''} onClick={() => setCategory('')}>
              All
            </button>
            {CATEGORIES.map((c) => (
              <button key={c} type="button" className={category === c ? 'is-active' : ''} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <Card>
              <EmptyState title="No market analysis published yet" />
            </Card>
          ) : (
            <div className="pt-coursegrid">
              {shown.map((a) => (
                <article key={str(a, 'id')} className="pt-course">
                  {str(a, 'image_url') ? (
                    <div className="pt-course__thumb">
                      <img src={str(a, 'image_url')} alt="" loading="lazy" decoding="async" width={480} height={270} />
                    </div>
                  ) : null}
                  <div className="pt-course__body">
                    <p className="pt-course__meta">
                      <Badge value={str(a, 'category')} /> <small>{fmtDate(a.published_at)}</small>
                    </p>
                    <h3>{str(a, 'title')}</h3>
                    <p className="pt-course__sum">{str(a, 'summary')}</p>
                    <Link className="pt-btn pt-btn--sm" to={`/student/education/${str(a, 'id')}`}>
                      Read the report
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
          <div className="pt-twocol">
            <Card title="Learning videos">
              {q.data.videos.length === 0 ? (
                <EmptyState title="Video lessons from your courses appear here" />
              ) : (
                <ul className="pt-list">
                  {q.data.videos.map((v) => (
                    <li key={str(v, 'id')}>
                      <span>
                        <b>{str(v, 'title')}</b>
                        <small>{str(v, 'course.title')}</small>
                      </span>
                      <Link className="pt-btn pt-btn--sm" to={`/student/learning/${str(v, 'course_id')}/lesson/${str(v, 'id')}`}>
                        Watch
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Downloads">
              {q.data.downloads.length === 0 ? (
                <EmptyState title="Materials from your courses appear here" />
              ) : (
                <ul className="pt-list">
                  {q.data.downloads.map((m) => (
                    <li key={str(m, 'id')}>
                      <span>
                        <b>{str(m, 'title')}</b>
                        <small>{str(m, 'course.title')}</small>
                      </span>
                      <MaterialLink title="Download" filePath={str(m, 'file_path') || undefined} externalUrl={str(m, 'external_url') || undefined} />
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

export function AnalysisView() {
  const { id = '' } = useParams();
  useDocTitle('Market analysis');
  const q = useAsync(() => selectOne('market_analyses', { filters: [['id', 'eq', id], ['status', 'eq', 'published']] }), [id]);
  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const a = q.data;
  if (!a) return <EmptyState title="Report not found" action={<Link className="pt-btn" to="/student/education">Back to education</Link>} />;
  return (
    <>
      <PageHeader title={str(a, 'title')} subtitle={`${str(a, 'category')} · ${fmtDate(a.published_at)}`} actions={<Link className="pt-btn" to="/student/education">All reports</Link>} />
      <Card>
        {str(a, 'image_url') ? <img className="pt-hero-img" src={str(a, 'image_url')} alt="" loading="lazy" decoding="async" /> : null}
        {str(a, 'summary') ? <p className="pt-lede">{str(a, 'summary')}</p> : null}
        <Paragraphs text={str(a, 'body')} />
        <Disclaimer />
      </Card>
    </>
  );
}
