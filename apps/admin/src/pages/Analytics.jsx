import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import LineChart from '../components/LineChart';
import Markdown from '../components/Markdown';

const BLUE = '#257de0';
const PREV = '#8b929e';
const RANGES = [[7, '7 days'], [28, '28 days'], [90, '3 months'], [180, '6 months'], [480, '16 months']];
const TABS = [['performance', 'Search performance'], ['page1', 'Page-1 tracker'], ['opportunities', 'Opportunities'], ['agents', 'Agent reports'], ['actions', 'Site actions']];

const int = (v) => (v === null || v === undefined ? '—' : Math.round(v).toLocaleString('en-US'));
const pct = (v, d = 1) => (v === null || v === undefined ? '—' : `${(v * 100).toFixed(d)}%`);
const pos1 = (v) => (v === null || v === undefined ? '—' : v.toFixed(1));
const METRICS = {
  clicks: { label: 'Total clicks', fmt: int },
  impressions: { label: 'Total impressions', fmt: int },
  ctr: { label: 'Average CTR', fmt: (v) => pct(v) },
  position: { label: 'Average position', fmt: pos1, invert: true },
};

export default function Analytics() {
  const [tab, setTab] = useState('performance');
  const [source, setSource] = useState('gsc');
  const [days, setDays] = useState(28);
  const [status, setStatus] = useState(null);

  const loadStatus = () => api.get('/api/search/status').then(setStatus).catch(() => setStatus({}));
  useEffect(() => { loadStatus(); }, []);

  const searchTab = ['performance', 'page1', 'opportunities'].includes(tab);
  return (
    <div className="analytics">
      <div className="page-header">
        <h2>Analytics</h2>
        {searchTab && (
          <div className="toolbar">
            <div className="seg">
              {[['gsc', 'Google'], ['bing', 'Bing']].map(([k, l]) => (
                <button key={k} type="button" className={source === k ? 'on' : ''} onClick={() => setSource(k)}>{l}</button>
              ))}
            </div>
            {tab !== 'opportunities' && (
              <div className="seg">
                {RANGES.map(([d, l]) => (
                  <button key={d} type="button" className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{l}</button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="tabs">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {searchTab && <SourceStatus status={status?.[source]} source={source} onSynced={loadStatus} />}
      {tab === 'performance' && <Performance source={source} days={days} />}
      {tab === 'page1' && <PageOne source={source} days={days} />}
      {tab === 'opportunities' && <Opportunities source={source} />}
      {tab === 'agents' && <AgentReports />}
      {tab === 'actions' && <SiteActions />}
    </div>
  );
}

// ------------------------------------------------------------------ connection status
function SourceStatus({ status, source, onSynced }) {
  const [busy, setBusy] = useState(false);
  if (!status) return null;
  const name = source === 'gsc' ? 'Google Search Console' : 'Bing Webmaster Tools';
  const sync = async () => {
    setBusy(true);
    await api.post('/api/search/sync').catch(() => null);
    setTimeout(() => { setBusy(false); onSynced(); }, 8000);
  };
  if (!status.configured && !status.days) {
    return (
      <div className="card notice">
        <strong>{name} is not connected yet.</strong>
        {source === 'gsc' ? (
          <ol>
            <li>In Google Cloud, create a project, enable the <em>Google Search Console API</em> and create a service account with a JSON key.</li>
            <li>In Search Console, open orbittraining.ae, then Settings &gt; Users and permissions, and add the service account email as a <em>Restricted</em> user.</li>
            <li>Put the JSON file on the server and set <code>GSC_SERVICE_ACCOUNT_JSON</code> (and <code>GSC_SITE_URL</code> if the property is not <code>sc-domain:orbittraining.ae</code>) in apps/api/.env.</li>
          </ol>
        ) : (
          <ol>
            <li>In Bing Webmaster Tools, open Settings &gt; API access and generate an API key.</li>
            <li>Set <code>BING_WEBMASTER_API_KEY</code> (and <code>BING_SITE_URL</code> if needed) in apps/api/.env.</li>
          </ol>
        )}
        <p className="hint">Data then syncs every morning; the first Google sync loads about 16 months of history.</p>
      </div>
    );
  }
  return (
    <div className="sync-line">
      <span>
        {name}: data {status.firstDate || '—'} to {status.lastDate || '—'}
        {status.lastSync && <> · synced {new Date(status.lastSync).toLocaleString('en-GB')}</>}
      </span>
      {status.lastError && <span className="bad"> · last sync failed: {status.lastError}</span>}
      {status.configured && <button type="button" className="link-btn" disabled={busy} onClick={sync}>{busy ? 'Syncing…' : 'Sync now'}</button>}
    </div>
  );
}

const useApi = (url) => {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    api.get(url).then((data) => live && setState({ data })).catch((e) => live && setState({ error: e.message }));
    return () => { live = false; };
  }, [url]);
  return state;
};

/** Page controls: "1–25 of 3,524", first/previous/numbers/next/last, and rows per page. */
function Pager({ page, pages, total, pageSize, onPage, onPageSize, sizes = [10, 25, 50, 100] }) {
  if (!total) return null;
  // Changing page brings the top of the list back into view, so nobody has to scroll up again.
  const go = (n, e) => { onPage(n); const card = e.currentTarget.closest('.card'); if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' }); };
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const nums = [];
  for (let n = Math.max(1, page - 2); n <= Math.min(pages, page + 2); n += 1) nums.push(n);
  return (
    <nav className="pager" aria-label="Pages">
      <span className="hint">{from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()}</span>
      <div className="pager-btns">
        <button type="button" onClick={(e) => go(1, e)} disabled={page <= 1} aria-label="First page">«</button>
        <button type="button" onClick={(e) => go(page - 1, e)} disabled={page <= 1} aria-label="Previous page">‹</button>
        {nums[0] > 1 && <span className="hint">…</span>}
        {nums.map((n) => (
          <button key={n} type="button" className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={(e) => go(n, e)}>{n}</button>
        ))}
        {nums[nums.length - 1] < pages && <span className="hint">…</span>}
        <button type="button" onClick={(e) => go(page + 1, e)} disabled={page >= pages} aria-label="Next page">›</button>
        <button type="button" onClick={(e) => go(pages, e)} disabled={page >= pages} aria-label="Last page">»</button>
      </div>
      {onPageSize && (
        <label className="hint">
          Rows{' '}
          <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>
            {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      )}
    </nav>
  );
}

const pair = (cur = [], prev = [], key) => [
  { name: 'This period', color: BLUE, points: cur.map((r) => ({ label: r.date, value: r[key] })) },
  { name: 'Previous period', color: PREV, dashed: true, points: prev.map((r) => ({ label: r.date, value: r[key] })) },
];

function Delta({ cur, prev, invert, fmt = (v) => `${Math.round(v)}%` }) {
  if (cur === null || cur === undefined || prev === null || prev === undefined || prev === 0) return null;
  const change = invert ? prev - cur : ((cur - prev) / Math.abs(prev)) * 100;
  if (Math.abs(change) < (invert ? 0.05 : 0.5)) return <span className="delta">no change</span>;
  const good = change > 0;
  return <span className={`delta ${good ? 'up' : 'down'}`}>{good ? '▲' : '▼'} {invert ? Math.abs(change).toFixed(1) : fmt(Math.abs(change))}</span>;
}

// ------------------------------------------------------------------ Search performance
function Performance({ source, days }) {
  const [metric, setMetric] = useState('clicks');
  const ov = useApi(`/api/search/overview?source=${source}&days=${days}`);
  const d = ov.data;
  if (ov.error) return <p className="bad">{ov.error}</p>;
  if (ov.loading && !d) return <p>Loading…</p>;
  if (!d?.period) return <p className="hint">No search data yet.</p>;
  const t = d.totals;
  const metricKeys = Object.keys(METRICS).filter((k) => !(source === 'bing' && k === 'position')); // Bing gives no daily average position
  return (
    <>
      <p className="hint">{d.period.start} to {d.period.end}, compared with {d.period.prevStart} to {d.period.prevEnd}. {source === 'bing' ? 'Bing reports search terms in weekly totals.' : 'Google data runs 2-3 days behind.'}</p>
      <div className="kpis">
        {metricKeys.map((k) => (
          <button key={k} type="button" className={`kpi ${metric === k ? 'on' : ''}`} onClick={() => setMetric(k)}>
            <span className="kpi-label">{METRICS[k].label}</span>
            <span className="kpi-value">{METRICS[k].fmt(t.current[k])}</span>
            <span className="kpi-prev">
              was {METRICS[k].fmt(t.previous[k])} <Delta cur={t.current[k]} prev={t.previous[k]} invert={METRICS[k].invert} />
            </span>
          </button>
        ))}
      </div>
      <div className="card">
        <h4 className="card-title">{METRICS[metric].label} per day</h4>
        <LineChart series={pair(d.current, d.previous, metric)} format={METRICS[metric].fmt} invert={METRICS[metric].invert} ariaLabel={`${METRICS[metric].label} per day`} />
      </div>
      <RowsTable source={source} days={days} />
    </>
  );
}

const BUCKETS = [['all', 'All', () => true], ['top3', 'Top 3', (p) => p <= 3], ['p1', 'Page 1', (p) => p <= 10], ['p2', 'Page 2', (p) => p > 10 && p <= 20], ['deep', 'Beyond 20', (p) => p > 20]];

function RowsTable({ source, days }) {
  const [dim, setDim] = useState('query');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [bucket, setBucket] = useState('all');
  const [sort, setSort] = useState(['clicks', -1]);
  const [open, setOpen] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [exporting, setExporting] = useState(false);
  useEffect(() => { const id = setTimeout(() => setQ(search), 350); return () => clearTimeout(id); }, [search]);
  useEffect(() => setOpen(null), [dim, source, days, page]);
  useEffect(() => setPage(1), [dim, source, days, q, bucket, sort, pageSize]);
  const base = `/api/search/rows?source=${source}&days=${days}&dim=${dim}&search=${encodeURIComponent(q)}&bucket=${bucket}&sort=${sort[0]}&dir=${sort[1] > 0 ? 'asc' : 'desc'}`;
  const res = useApi(`${base}&page=${page}&pageSize=${pageSize}`);
  const rows = res.data?.rows || [];
  const total = res.data?.total || 0;

  const th = (k, label, title) => (
    <th className="sortable" title={title} onClick={() => setSort(([s, d]) => [k, s === k ? -d : -1])}>
      {label}{sort[0] === k ? (sort[1] < 0 ? ' ↓' : ' ↑') : ''}
    </th>
  );
  const exportCsv = async () => {
    setExporting(true);
    let all;
    try { all = (await api.get(`${base}&export=1`)).rows || []; } catch (e) { alert(e.message); return; } finally { setExporting(false); }
    const head = [dim, 'clicks', 'previous clicks', 'impressions', 'ctr', 'position', 'previous position'];
    const lines = all.map((r) => [r.key, r.clicks, r.prevClicks, r.impressions, r.ctr.toFixed(4), r.position?.toFixed(2), r.prevPosition?.toFixed(2) ?? ''].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${source}-${dim === 'query' ? 'queries' : 'pages'}-${days}d.csv`;
    a.click();
  };

  return (
    <div className="card">
      <div className="table-tools">
        <div className="seg">
          {[['query', 'Queries'], ['page', 'Pages']].map(([k, l]) => (
            <button key={k} type="button" className={dim === k ? 'on' : ''} onClick={() => setDim(k)}>{l}</button>
          ))}
        </div>
        <input className="search" placeholder={dim === 'query' ? 'Filter queries (e.g. revit)' : 'Filter pages (e.g. /courses/)'} value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="seg small">
          {BUCKETS.map(([k, l]) => <button key={k} type="button" className={bucket === k ? 'on' : ''} onClick={() => setBucket(k)}>{l}</button>)}
        </div>
        <button type="button" className="link-btn" onClick={exportCsv} disabled={!total || exporting}>{exporting ? 'Exporting…' : 'Export CSV'}</button>
      </div>
      <p className="hint">{total.toLocaleString()} {dim === 'query' ? 'search terms' : 'pages'}{res.loading ? ' · loading…' : ''}. Click a row to see its daily trend. Export CSV downloads all of them.</p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>{dim === 'query' ? 'Search term' : 'Page'}</th>
              {th('clicks', 'Clicks')}
              {th('dClicks', 'Change', 'Clicks compared with the previous period')}
              {th('impressions', 'Impressions')}
              {th('ctr', 'CTR')}
              {th('position', 'Position', 'Average position (1 = top result)')}
              {th('dPos', 'Moved', 'Positions gained (+) or lost (−) since the previous period')}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Row key={r.key} r={r} dim={dim} open={open === r.key} onToggle={() => setOpen(open === r.key ? null : r.key)} source={source} days={days} />
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={res.data?.page || page} pages={res.data?.pages || 1} total={total} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
    </div>
  );
}

function Row({ r, dim, open, onToggle, source, days }) {
  const label = dim === 'page' ? r.key.replace(/^https?:\/\/(www\.)?orbittraining\.ae/, '') || '/' : r.key;
  return (
    <>
      <tr className={`clickable ${open ? 'open' : ''}`} onClick={onToggle}>
        <td className="key">{label}{dim === 'query' && r.others > 1 && <span className="tag" title="More than one of your pages shows for this search">{r.others} pages</span>}</td>
        <td>{int(r.clicks)}</td>
        <td className={r.dClicks > 0 ? 'up' : r.dClicks < 0 ? 'down' : ''}>{r.dClicks > 0 ? '+' : ''}{int(r.dClicks)}</td>
        <td>{int(r.impressions)}</td>
        <td>{pct(r.ctr)}</td>
        <td><PosBadge p={r.position} /></td>
        <td className={r.dPos > 0.05 ? 'up' : r.dPos < -0.05 ? 'down' : ''}>{r.dPos === null ? 'new' : `${r.dPos > 0 ? '+' : ''}${r.dPos.toFixed(1)}`}</td>
      </tr>
      {open && (
        <tr className="detail">
          <td colSpan="7"><TrendDetail source={source} days={days} dim={dim} value={r.key} /></td>
        </tr>
      )}
    </>
  );
}

function PosBadge({ p }) {
  if (p === null || p === undefined) return '—';
  const cls = p <= 3 ? 'top3' : p <= 10 ? 'p1' : p <= 20 ? 'p2' : 'deep';
  return <span className={`pos ${cls}`}>{p.toFixed(1)}</span>;
}

function TrendDetail({ source, days, dim, value }) {
  const [metric, setMetric] = useState('position');
  const res = useApi(`/api/search/trend?source=${source}&days=${days}&${dim}=${encodeURIComponent(value)}`);
  if (res.loading) return <p className="hint">Loading trend…</p>;
  if (!res.data?.period) return null;
  return (
    <div className="trend">
      <div className="seg small">
        {['position', 'clicks', 'impressions', 'ctr'].map((k) => (
          <button key={k} type="button" className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>{{ position: 'Position', clicks: 'Clicks', impressions: 'Impressions', ctr: 'CTR' }[k]}</button>
        ))}
      </div>
      <LineChart series={pair(res.data.current, res.data.previous, metric)} format={METRICS[metric].fmt} invert={METRICS[metric].invert} height={180} ariaLabel={`${value}: ${metric} per day`} />
      {dim === 'page' && <a className="link-btn" href={value} target="_blank" rel="noreferrer">Open page ↗</a>}
    </div>
  );
}

// ------------------------------------------------------------------ Page-1 tracker
function PageOne({ source, days }) {
  const res = useApi(`/api/search/visibility?source=${source}&days=${days}`);
  const d = res.data;
  if (res.loading && !d) return <p>Loading…</p>;
  if (!d?.period || !d.current.length) return <p className="hint">No search data yet.</p>;
  const avg = (list, k) => (list.length ? list.reduce((a, r) => a + (r[k] || 0), 0) / list.length : null);
  const last = d.current[d.current.length - 1];
  const buckets = [['top3', 'Positions 1-3'], ['p4to10', 'Positions 4-10'], ['page2', 'Page 2 (11-20)'], ['beyond', 'Beyond page 2']];
  return (
    <>
      <p className="hint">
        How many of the search terms you appeared for each day had an average position of 10 or better ({source === 'bing' ? 'Bing' : 'Google'} page 1). {source === 'bing' && 'Bing reports in weekly buckets, so each point is a week. '}
        {source === 'bing' ? 'Based on Bing Webmaster Tools data.' : 'Based on Search Console data: the real positions searchers saw, from every search, not a sample.'}
      </p>
      <div className="kpis">
        <div className="kpi static">
          <span className="kpi-label">On page 1 ({last.date})</span>
          <span className="kpi-value">{int(last.page1)}</span>
          <span className="kpi-prev">of {int(last.total)} search terms that day</span>
        </div>
        <div className="kpi static">
          <span className="kpi-label">Page-1 terms per day (average)</span>
          <span className="kpi-value">{int(avg(d.current, 'page1'))}</span>
          <span className="kpi-prev">was {int(avg(d.previous, 'page1'))} <Delta cur={avg(d.current, 'page1')} prev={avg(d.previous, 'page1')} /></span>
        </div>
        <div className="kpi static">
          <span className="kpi-label">Impressions on page 1</span>
          <span className="kpi-value">{pct(avg(d.current, 'page1share'), 0)}</span>
          <span className="kpi-prev">was {pct(avg(d.previous, 'page1share'), 0)} <Delta cur={avg(d.current, 'page1share')} prev={avg(d.previous, 'page1share')} /></span>
        </div>
        <div className="kpi static">
          <span className="kpi-label">In the top 3 (average per day)</span>
          <span className="kpi-value">{int(avg(d.current, 'top3'))}</span>
          <span className="kpi-prev">was {int(avg(d.previous, 'top3'))} <Delta cur={avg(d.current, 'top3')} prev={avg(d.previous, 'top3')} /></span>
        </div>
      </div>
      <div className="card">
        <h4 className="card-title">Search terms on page 1, per day</h4>
        <LineChart series={pair(d.current, d.previous, 'page1')} format={int} ariaLabel="Search terms on page 1 per day" />
      </div>
      <div className="card">
        <h4 className="card-title">Share of impressions shown on page 1</h4>
        <LineChart series={pair(d.current, d.previous, 'page1share')} format={(v) => pct(v, 0)} ariaLabel="Share of impressions on page 1" />
      </div>
      <div className="card">
        <h4 className="card-title">Where your search terms rank (average per day)</h4>
        <table className="data">
          <thead><tr><th>Position band</th><th>This period</th><th>Previous period</th><th>Change</th></tr></thead>
          <tbody>
            {buckets.map(([k, l]) => (
              <tr key={k}>
                <td><span className={`pos ${k === 'top3' ? 'top3' : k === 'p4to10' ? 'p1' : k === 'page2' ? 'p2' : 'deep'}`}>{l}</span></td>
                <td>{int(avg(d.current, k))}</td>
                <td>{int(avg(d.previous, k))}</td>
                <td><Delta cur={avg(d.current, k)} prev={avg(d.previous, k)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">To see which terms are in each band, use Search performance &gt; Queries and the Top 3 / Page 1 / Page 2 filters.</p>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ Opportunities
function Opportunities({ source }) {
  const agent = source === 'gsc' ? 'search-insights' : 'search-insights-bing';
  const list = useApi(`/api/marketing-reports?agent=${agent}&limit=1`);
  const id = list.data?.reports?.[0]?.id;
  if (list.loading) return <p>Loading…</p>;
  if (!id) return <p className="hint">The daily analysis appears here after the first data sync.</p>;
  return <ReportView id={id} />;
}

// ------------------------------------------------------------------ Agent reports
function AgentReports() {
  const [agent, setAgent] = useState('');
  const [openId, setOpenId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(1), [agent, pageSize]);
  const res = useApi(`/api/marketing-reports?page=${page}&pageSize=${pageSize}${agent ? `&agent=${encodeURIComponent(agent)}` : ''}`);
  if (openId) {
    return (
      <>
        <button type="button" className="link-btn" onClick={() => setOpenId(null)}>← All reports</button>
        <ReportView id={openId} />
      </>
    );
  }
  const d = res.data;
  return (
    <>
      <p className="hint">Every marketing and SEO agent saves its daily findings here. The built-in agent is <strong>search-insights</strong>; other agents post with the agent token (see the note below).</p>
      <div className="agent-cards">
        <button type="button" className={`agent-card ${agent === '' ? 'on' : ''}`} onClick={() => setAgent('')}>
          <strong>All agents</strong><span>{(d?.agents || []).reduce((a, x) => a + x.count, 0)} reports</span>
        </button>
        {(d?.agents || []).map((a) => (
          <button key={a.agent} type="button" className={`agent-card ${agent === a.agent ? 'on' : ''}`} onClick={() => setAgent(a.agent)}>
            <strong>{a.agent}</strong><span>{a.count} reports · last {new Date(a.last).toLocaleDateString('en-GB')}</span>
          </button>
        ))}
      </div>
      <div className="card">
        {!d?.reports?.length ? <p className="hint">No reports yet.</p> : (
          <table className="data">
            <thead><tr><th>Date</th><th>Agent</th><th>Report</th></tr></thead>
            <tbody>
              {d.reports.map((r) => (
                <tr key={r.id} className="clickable" onClick={() => setOpenId(r.id)}>
                  <td>{new Date(r.createdAt).toLocaleString('en-GB')}</td>
                  <td><span className="tag">{r.agent}</span></td>
                  <td className="key"><strong>{r.title}</strong><div className="hint">{r.summary}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pager page={d?.page || page} pages={d?.pages || 1} total={d?.total || 0} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
      </div>
      <div className="card notice">
        <strong>Connecting another agent</strong>
        <p className="hint">
          An agent sends <code>POST /api/marketing-reports</code> with the header <code>X-Agent-Token</code> (the <code>MARKETING_AGENT_TOKEN</code> value in apps/api/.env) and a JSON body:
          <code> {'{ "agent": "keyword-research", "title": "...", "summary": "...", "data": { "sections": [ { "title": "...", "rows": [ {...} ] } ] } }'}</code>.
          Sections with rows show as tables; anything else in <code>data</code> is shown as-is.
        </p>
      </div>
    </>
  );
}

function ReportView({ id }) {
  const res = useApi(`/api/marketing-reports/${id}`);
  const r = res.data;
  if (res.loading) return <p>Loading…</p>;
  if (!r) return <p className="bad">{res.error}</p>;
  const sections = Array.isArray(r.data?.sections) ? r.data.sections : null;
  const k = r.data?.kpis;
  return (
    <>
      <div className="card">
        <div className="hint">{r.agent} · {new Date(r.createdAt).toLocaleString('en-GB')}</div>
        <h3 className="card-title">{r.title}</h3>
        {r.summary && <p>{r.summary}</p>}
        {k && (
          <div className="kpis">
            <div className="kpi static"><span className="kpi-label">Search terms on page 1</span><span className="kpi-value">{int(k.page1)}</span><span className="kpi-prev">was {int(k.prevPage1)} <Delta cur={k.page1} prev={k.prevPage1} /></span></div>
            <div className="kpi static"><span className="kpi-label">In the top 3</span><span className="kpi-value">{int(k.top3)}</span><span className="kpi-prev">of {int(k.queries)} terms</span></div>
            <div className="kpi static"><span className="kpi-label">Clicks (tracked terms)</span><span className="kpi-value">{int(k.clicks)}</span><span className="kpi-prev">was {int(k.prevClicks)} <Delta cur={k.clicks} prev={k.prevClicks} /></span></div>
          </div>
        )}
      </div>
      {sections && sections.map((s) => <Section key={s.key || s.title} s={s} />)}
      {!sections && typeof r.data?.markdown === 'string' && (
        <div className="card">
          {r.data.file && <div className="hint">File: {r.data.file}</div>}
          <Markdown text={r.data.markdown} />
        </div>
      )}
      {!sections && r.data && typeof r.data.markdown !== 'string' && <div className="card"><pre className="json">{JSON.stringify(r.data, null, 2)}</pre></div>}
    </>
  );
}

const COL_LABELS = {
  query: 'Search term', page: 'Page', position: 'Position', prevPosition: 'Was', impressions: 'Impressions', clicks: 'Clicks',
  prevClicks: 'Clicks before', ctr: 'CTR', expectedCtr: 'Typical CTR', action: 'What to do', pages: 'Competing pages',
};
const fmtCell = (k, v) => {
  if (v === null || v === undefined) return '—';
  if (k === 'pages' && Array.isArray(v)) return v.map((p) => <div key={p.page}>{p.page} <span className="hint">pos {pos1(p.position)}, {int(p.impressions)} impr.</span></div>);
  if (/position/i.test(k) && typeof v === 'number') return pos1(v);
  if (/ctr/i.test(k) && typeof v === 'number') return pct(v);
  if (typeof v === 'number') return int(v);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

function Section({ s }) {
  const rows = Array.isArray(s.rows) ? s.rows : [];
  const [page, setPage] = useState(1);
  const size = 10;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const shown = rows.slice((page - 1) * size, page * size);
  const ORDER = ['query', 'page', 'pages', 'position', 'prevPosition', 'clicks', 'prevClicks', 'impressions', 'ctr', 'expectedCtr'];
  const found = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const cols = [...ORDER.filter((c) => found.includes(c)), ...found.filter((c) => !ORDER.includes(c) && c !== 'action'), ...(found.includes('action') ? ['action'] : [])];
  return (
    <div className="card">
      <h4 className="card-title">{s.title} <span className="count">{rows.length}</span></h4>
      {s.note && <p className="hint">{s.note}</p>}
      {!rows.length ? <p className="hint">Nothing here this time.</p> : (
        <div className="table-scroll">
          <table className="data">
            <thead><tr>{cols.map((c) => <th key={c}>{COL_LABELS[c] || c}</th>)}</tr></thead>
            <tbody>
              {shown.map((row, i) => (
                <tr key={(page - 1) * size + i}>
                  {cols.map((c) => (
                    <td key={c} className={c === 'action' ? 'action' : ['query', 'page', 'pages'].includes(c) || typeof row[c] === 'string' ? 'key' : ''}>
                      {c === 'position' || c === 'prevPosition' ? <PosBadge p={row[c]} /> : fmtCell(c, row[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > size && <Pager page={page} pages={pages} total={rows.length} pageSize={size} onPage={setPage} />}
    </div>
  );
}

// ------------------------------------------------------------------ Site actions (existing click tracking)
const TYPE_LABELS = { whatsapp: 'WhatsApp clicks', call: 'Call clicks', cta_click: 'Enrol / demo clicks', job_apply: 'Job apply clicks' };

function SiteActions() {
  const [days, setDays] = useState(30);
  const res = useApi(`/api/events/summary?days=${days}`);
  const data = res.data;
  const series = useMemo(() => {
    if (!data) return [];
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      out.push({ label: d, value: data.byDay[d] || 0 });
    }
    return [{ name: 'Clicks', color: BLUE, points: out }];
  }, [data, days]);
  return (
    <>
      <div className="toolbar">
        <div className="seg">
          {[7, 30, 90].map((d) => <button key={d} type="button" className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{d} days</button>)}
        </div>
      </div>
      {!data ? <p>Loading…</p> : (
        <>
          <div className="kpis">
            <div className="kpi static"><span className="kpi-label">All tracked clicks</span><span className="kpi-value">{int(data.total)}</span></div>
            {Object.keys(TYPE_LABELS).map((t) => (
              <div key={t} className="kpi static"><span className="kpi-label">{TYPE_LABELS[t]}</span><span className="kpi-value">{int(data.byType[t] || 0)}</span></div>
            ))}
          </div>
          <div className="card">
            <h4 className="card-title">Clicks per day</h4>
            <LineChart series={series} format={int} ariaLabel="Site action clicks per day" />
          </div>
          <div className="card">
            <h4 className="card-title">Top courses by click activity</h4>
            {data.topCourses.length === 0 ? <p className="hint">No course-linked clicks yet.</p> : (
              <table className="data">
                <thead><tr><th>Course</th><th>Clicks</th></tr></thead>
                <tbody>{data.topCourses.map((c) => <tr key={c.slug}><td>{c.name}</td><td>{c.count}</td></tr>)}</tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
