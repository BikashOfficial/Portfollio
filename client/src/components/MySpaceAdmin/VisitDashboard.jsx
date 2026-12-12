import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import api from '../../services/api';

const numbers = new Intl.NumberFormat();
const weekdays = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });
const dates = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

export default function VisitDashboard() {
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    api.get('/analytics/visits', { signal: request.signal }).then(({ data }) => {
      if (!Array.isArray(data.daily) || data.daily.length !== 7) throw new Error('Invalid traffic data');
      if (!request.signal.aborted) setResult({ stats: data });
    }).catch(() => {
      if (!request.signal.aborted) setResult({ error: 'Could not load visits. Try refreshing.' });
    });
    return () => request.abort();
  }, [refresh]);

  const stats = result?.stats;
  const peak = stats ? Math.max(1, ...stats.daily.map(day => day.visits)) : 1;

  return <div className="visit-dashboard">
    <div className="visit-dashboard-toolbar">
      <p>Homepage and résumé visits · UTC</p>
      <button type="button" disabled={!result} onClick={() => {
        setResult(null);
        setRefresh(current => current + 1);
      }}><RefreshCw aria-hidden="true" /> Refresh</button>
    </div>
    {!result && <p role="status">Loading visits…</p>}
    {result?.error && <p role="alert">{result.error}</p>}
    {stats && <>
      <dl className="visit-totals">
        {[['All-time visits', stats.total], ['Today', stats.today], ['Last 30 days', stats.last30Days]].map(([label, count]) =>
          <div className="collection" key={label}>
            <dt>{label}</dt>
            <dd>{numbers.format(count)}</dd>
          </div>
        )}
      </dl>
      <div className="collection visit-trend">
        <h2>Daily visits</h2>
        <p>{dates.formatRange(new Date(stats.daily[0].date), new Date(stats.daily.at(-1).date))}</p>
        {stats.total === 0 && <p>Visits will appear here as people open the portfolio.</p>}
        <ul className="visit-chart" aria-label="Visits for the last seven days">
          {stats.daily.map(({ date, visits }) => <li key={date}>
            <span>{numbers.format(visits)}</span>
            <div className="visit-bar-track" aria-hidden="true">
              <div style={{ height: (visits / peak) * 100 + '%' }} />
            </div>
            <time dateTime={date} title={dates.format(new Date(date))}>{weekdays.format(new Date(date))}</time>
          </li>)}
        </ul>
      </div>
    </>}
  </div>;
}
