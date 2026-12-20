import { useState } from 'react';
import { Download } from 'lucide-react';
import { BarChart, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatCard } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { rpc } from '../../../lib/db';
import { downloadCsv, toCsv } from '../../../lib/csv';
import { isoDate } from '../../../lib/format';

const KINDS: Array<{ value: string; label: string }> = [
  { value: 'registrations', label: 'Student registration' },
  { value: 'enrolments', label: 'Course enrolment' },
  { value: 'course_completion', label: 'Course completion' },
  { value: 'attendance', label: 'Student attendance' },
  { value: 'mentorship', label: 'Mentorship participation' },
  { value: 'engagement', label: 'Student engagement' },
  { value: 'activities', label: 'Administrative activities' },
];

interface Report {
  columns: string[];
  rows: unknown[][];
}

function cellText(v: unknown): string {
  return v === null || v === undefined ? '' : String(v);
}

export default function Reports() {
  useDocTitle('Reports');
  const [kind, setKind] = useState('registrations');
  const [from, setFrom] = useState(() => isoDate(new Date(Date.now() - 90 * 86400000)));
  const [to, setTo] = useState(() => isoDate(new Date()));
  const q = useAsync(async () => {
    const raw = await rpc<{ columns?: unknown; rows?: unknown }>('kfx_report', { p_kind: kind, p_from: from, p_to: to });
    const columns = Array.isArray(raw?.columns) ? (raw.columns as unknown[]).map(String) : [];
    const rows = Array.isArray(raw?.rows) ? (raw.rows as unknown[][]) : [];
    return { columns, rows } as Report;
  }, [kind, from, to]);

  const label = KINDS.find((k) => k.value === kind)?.label ?? 'Report';
  const data = q.data;
  const chart = data && kind === 'course_completion' ? data.rows.slice(0, 12).map((r) => ({ label: cellText(r[0]).slice(0, 8), value: Number(r[3]) || 0 })) : [];

  return (
    <>
      <PageHeader
        title="Reports and analytics"
        subtitle="Choose a report and a date range, then export it as CSV."
        actions={
          <button type="button" className="pt-btn pt-btn--primary" disabled={!data || data.rows.length === 0} onClick={() => data && downloadCsv(`${kind}-${from}-to-${to}`, toCsv(data.columns, data.rows))}>
            <Download size={16} aria-hidden="true" /> Export CSV
          </button>
        }
      />
      <div className="pt-toolbar">
        <label className="pt-filter">
          <span className="pt-sr">Report</span>
          <select className="pt-input" value={kind} onChange={(e) => setKind(e.target.value)}>
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label className="pt-filter">
          <span className="pt-sr">From</span>
          <input className="pt-input" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="pt-filter">
          <span className="pt-sr">To</span>
          <input className="pt-input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !data ? (
        <Skeleton rows={6} />
      ) : data ? (
        <>
          <div className="pt-statgrid">
            <StatCard label={label} value={data.rows.length} hint="rows in this report" tone="blue" />
          </div>
          {chart.length > 0 ? (
            <Card title="Completion rate by course (%)">
              <BarChart data={chart} />
            </Card>
          ) : null}
          <Card className="pt-card--flush">
            {data.rows.length === 0 ? (
              <EmptyState title="No data for this period" text="Try a wider date range." />
            ) : (
              <div className="pt-tablewrap">
                <table className="pt-table">
                  <thead>
                    <tr>
                      {data.columns.map((c) => (
                        <th key={c} scope="col">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.slice(0, 200).map((r, i) => (
                      <tr key={i}>
                        {r.map((cell, n) => (
                          <td key={n} data-label={data.columns[n] ?? ''}>
                            {cellText(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.rows.length > 200 ? <p className="pt-hint pt-pad">Showing the first 200 rows. Export the CSV for all {data.rows.length}.</p> : null}
              </div>
            )}
          </Card>
        </>
      ) : null}
    </>
  );
}
