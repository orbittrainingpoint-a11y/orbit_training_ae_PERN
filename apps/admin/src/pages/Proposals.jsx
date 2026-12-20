import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Pager from '../components/Pager';

// Page changes written by the marketing agents. Nothing reaches the website until it is approved here.
const STATUSES = [['pending', 'Waiting'], ['approved', 'Approved (live)'], ['rejected', 'Rejected'], ['superseded', 'Replaced'], ['failed', 'Failed']];
const KIND_LABELS = { meta_description: 'Meta description', add_faqs: 'New FAQs', add_section: 'New section' };
const SITE = 'https://orbittraining.ae';
const pathOf = (p) => `${p.targetType === 'course' ? '/courses/' : '/blog/'}${p.targetSlug}`;
const when = (d) => (d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '');

// Same allow-list the API enforces; anything else is shown as plain text instead of rendered.
const OK_TAGS = /^(h2|h3|h4|p|ul|ol|li|strong|b|em|i|a|br|table|thead|tbody|tr|th|td)$/i;
function isSafe(html) {
  for (const m of String(html).matchAll(/<\s*(\/?)\s*([a-zA-Z0-9]+)([^>]*)>/g)) {
    if (!OK_TAGS.test(m[2])) return false;
    const attrs = m[3].replace(/\/\s*$/, '').trim();
    if (m[1] || !attrs) continue;
    if (m[2].toLowerCase() !== 'a' || !/^href\s*=\s*"(\/(?!\/)[^"]*|https:\/\/(www\.)?orbittraining\.ae[^"]*)"$/i.test(attrs)) return false;
  }
  return !/<!--|javascript:/i.test(html);
}
function Html({ html }) {
  const h = String(html || '');
  const wrapped = h.trim().startsWith('<') ? h : `<p>${h.replace(/</g, '&lt;')}</p>`;
  if (!isSafe(wrapped)) return <pre className="json">{h}</pre>;
  // eslint-disable-next-line react/no-danger
  return <div className="md" dangerouslySetInnerHTML={{ __html: wrapped }} />;
}

function useLoad(url, dep) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    api.get(url).then((data) => live && setState({ data })).catch((e) => live && setState({ error: e.message }));
    return () => { live = false; };
  }, [url, dep]);
  return state;
}

export default function Proposals() {
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [openId, setOpenId] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => setPage(1), [status, pageSize]);
  const res = useLoad(`/api/page-proposals?status=${status}&page=${page}&pageSize=${pageSize}`, tick);
  const d = res.data;

  if (openId) {
    return <ProposalView id={openId} onBack={() => { setOpenId(null); setTick((t) => t + 1); }} />;
  }
  return (
    <div>
      <h2>Agent page changes</h2>
      <p className="hint">
        The SEO agents look at your Search Console data every day, pick pages that are close to page 1 or get few clicks,
        and propose improvements. Clicking Approve puts the change on the website straight away; nothing changes before that. Every proposal is also emailed to you.
      </p>
      <div className="tabs">
        {STATUSES.map(([k, l]) => (
          <button key={k} type="button" className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>
            {l}{d?.counts?.[k] ? ` (${d.counts[k]})` : ''}
          </button>
        ))}
      </div>
      <div className="card">
        {res.error && <p className="bad">{res.error}</p>}
        {res.loading && !d && <p>Loading…</p>}
        {d && !d.proposals.length && <p className="hint">{status === 'pending' ? 'Nothing waiting. New proposals arrive after the agents\' daily run.' : 'None.'}</p>}
        {d?.proposals?.length > 0 && (
          <table className="data">
            <thead><tr><th>Proposed</th><th>Change</th><th>Page</th><th>Agent</th>{status !== 'pending' && <th>Decided</th>}</tr></thead>
            <tbody>
              {d.proposals.map((p) => (
                <tr key={p.id} className="clickable" onClick={() => setOpenId(p.id)}>
                  <td>{when(p.createdAt)}</td>
                  <td className="key">
                    <span className="tag">{KIND_LABELS[p.kind] || p.kind}</span> <strong>{p.summary}</strong>
                    {p.evidence?.factFlags?.length > 0 && <div className="warn-text">Check facts: {p.evidence.factFlags.join(', ')}</div>}
                  </td>
                  <td className="key">{pathOf(p)}</td>
                  <td>{p.agent}</td>
                  {status !== 'pending' && <td>{when(p.decidedAt)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pager page={d?.page || page} pages={d?.pages || 1} total={d?.total || 0} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} sizes={[10, 25, 50]} />
      </div>
    </div>
  );
}

function ProposalView({ id, onBack }) {
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const res = useLoad(`/api/page-proposals/${id}`, tick);
  const p = res.data;
  const act = async (action) => {
    if (action === 'undo' && !window.confirm('Take this change back off the website?')) return;
    setBusy(true);
    setMsg(null);
    try {
      await api.post(`/api/page-proposals/${id}/${action}`, {});
      setMsg({ ok: true, text: action === 'approve' ? 'Approved: the page is updated and search engines were notified.' : action === 'reject' ? 'Rejected.' : 'Undone: the page is back to how it was.' });
      setTick((t) => t + 1);
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  };
  if (res.loading && !p) return <p>Loading…</p>;
  if (!p) return <p className="bad">{res.error}</p>;
  const terms = p.evidence?.terms || [];
  const flags = p.evidence?.factFlags || [];
  return (
    <div>
      <button type="button" className="link-btn" onClick={onBack}>← All proposals</button>
      <div className="card">
        <div className="hint">{KIND_LABELS[p.kind] || p.kind} · {p.agent} · proposed {when(p.createdAt)} · status: <strong>{p.status}</strong>{p.decidedAt ? ` (${when(p.decidedAt)}${p.decidedBy ? `, ${p.decidedBy}` : ''})` : ''}</div>
        <h3 className="card-title">{p.summary}</h3>
        <p>Page: <a href={`${SITE}${p.path}`} target="_blank" rel="noreferrer">{p.live?.name || p.targetSlug}</a> <span className="hint">{p.path}</span></p>
        {p.reason && <p><strong>Why:</strong> {p.reason}</p>}
        {flags.length > 0 && (
          <div className="notice-warn">
            <strong>Check before approving:</strong> this text {flags.join(', ')}. Make sure every fact is true for Orbit; reject it if not.
          </div>
        )}
        {p.note && <p className="hint">Note: {p.note}</p>}
        {msg && <p className={msg.ok ? 'good' : 'bad'}>{msg.text}</p>}
        <div className="actions">
          {p.status === 'pending' && (
            <>
              <button type="button" className="btn" disabled={busy} onClick={() => act('approve')}>Approve and publish</button>
              <button type="button" className="btn secondary" disabled={busy} onClick={() => act('reject')}>Reject</button>
            </>
          )}
          {p.status === 'approved' && <button type="button" className="btn secondary" disabled={busy} onClick={() => act('undo')}>Undo this change</button>}
        </div>
      </div>

      {p.kind === 'meta_description' && (
        <div className="card compare">
          <div><h4 className="card-title">On the website now</h4><p>{p.live?.metaDescription || <em>(empty)</em>}</p><span className="hint">{(p.live?.metaDescription || '').length} characters</span></div>
          <div><h4 className="card-title">Proposed</h4><p>{p.proposed?.text}</p><span className="hint">{(p.proposed?.text || '').length} characters</span></div>
        </div>
      )}
      {p.kind === 'add_faqs' && (
        <div className="card">
          <h4 className="card-title">FAQs to add <span className="count">the page has {p.live?.faqCount ?? '?'} now</span></h4>
          {(p.proposed?.faqs || []).map((f) => (
            <div key={f.question} className="faq-preview"><strong>{f.question}</strong><Html html={f.answer} /></div>
          ))}
        </div>
      )}
      {p.kind === 'add_section' && (
        <div className="card">
          <h4 className="card-title">Section to add at the end of the {p.targetType === 'course' ? 'course description' : 'post'}</h4>
          <Html html={p.proposed?.html} />
        </div>
      )}

      {p.evidence?.competitors?.length > 0 && (
        <div className="card">
          <h4 className="card-title">Competitor pages checked first <span className="count">{p.evidence.competitors.length}</span></h4>
          <ul>{p.evidence.competitors.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer nofollow">{c.title || c.url}</a> <span className="hint">about {c.words.toLocaleString()} words</span></li>)}</ul>
          {p.evidence.gaps?.length > 0 && <><strong>What they cover that this page does not</strong><ul>{p.evidence.gaps.map((g) => <li key={g}>{g}</li>)}</ul></>}
        </div>
      )}

      {terms.length > 0 && (
        <div className="card">
          <h4 className="card-title">Search terms behind this change <span className="count">{terms.length}</span></h4>
          <div className="table-scroll">
            <table className="data">
              <thead><tr><th>Search term</th><th>Position</th><th>Impressions</th><th>Clicks</th></tr></thead>
              <tbody>{terms.map((t) => <tr key={t.query}><td className="key">{t.query}</td><td>{Number(t.position).toFixed(1)}</td><td>{t.impressions}</td><td>{t.clicks}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
