/**
 * Small Markdown renderer for agent reports. Builds React elements (never raw HTML), so a report
 * cannot inject markup or scripts. Supports headings, paragraphs, lists, tables, code blocks,
 * block quotes, rules and inline bold / italic / code / links.
 */
export default function Markdown({ text }) {
  return <div className="md">{blocks(String(text || '').replace(/\r/g, ''))}</div>;
}

function blocks(src) {
  const lines = src.split('\n');
  const out = [];
  let i = 0;
  // Front matter (--- ... ---) at the top is metadata: show it compactly.
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) {
      out.push(<pre key="fm" className="md-front">{lines.slice(1, end).join('\n')}</pre>);
      i = end + 1;
    }
  }
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    const key = `b${i}`;
    if (line.startsWith('```')) {
      const body = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) { body.push(lines[i]); i += 1; }
      i += 1;
      out.push(<pre key={key} className="md-code">{body.join('\n')}</pre>);
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const Tag = `h${Math.min(6, h[1].length + 1)}`;
      out.push(<Tag key={key}>{inline(h[2])}</Tag>);
      i += 1;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push(<hr key={key} />); i += 1; continue; }
    if (line.trim().startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(lines[i]); i += 1; }
      out.push(table(rows, key));
      continue;
    }
    if (/^\s*>/.test(line)) {
      const body = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) { body.push(lines[i].replace(/^\s*>\s?/, '')); i += 1; }
      out.push(<blockquote key={key}>{blocks(body.join('\n'))}</blockquote>);
      continue;
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      while (i < lines.length && (/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) items.push(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, ''));
        else items[items.length - 1] += ` ${lines[i].trim()}`;
        i += 1;
      }
      const L = ordered ? 'ol' : 'ul';
      out.push(<L key={key}>{items.map((t, n) => <li key={n}>{inline(t)}</li>)}</L>);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|\s*>|\s*\||\s*([-*+]|\d+[.)])\s+)/.test(lines[i])) { para.push(lines[i].trim()); i += 1; }
    out.push(<p key={key}>{inline(para.join(' '))}</p>);
  }
  return out;
}

function table(rows, key) {
  const cells = (r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const isRule = (r) => /^\s*\|?\s*:?-{2,}/.test(r);
  const head = cells(rows[0]);
  const body = rows.slice(isRule(rows[1] || '') ? 2 : 1).filter((r) => !isRule(r)).map(cells);
  return (
    <div key={key} className="table-scroll">
      <table className="data md-table">
        <thead><tr>{head.map((c, n) => <th key={n}>{inline(c)}</th>)}</tr></thead>
        <tbody>{body.map((r, n) => <tr key={n}>{r.map((c, m) => <td key={m}>{inline(c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const SAFE_URL = /^(https?:\/\/|\/(?!\/)|mailto:)/i;

function inline(text) {
  const out = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))|(\*[^*\s][^*]*\*)|(https?:\/\/[^\s)<>|]+)/g;
  let last = 0;
  let m;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (m[1]) out.push(<code key={n}>{t.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={n}>{inline(t.slice(2, -2))}</strong>);
    else if (m[3]) {
      const [, label, href] = t.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      out.push(SAFE_URL.test(href) ? <a key={n} href={href} target="_blank" rel="noreferrer noopener">{inline(label)}</a> : label);
    } else if (m[4]) out.push(<em key={n}>{t.slice(1, -1)}</em>);
    else out.push(<a key={n} href={t} target="_blank" rel="noreferrer noopener">{t}</a>);
    n += 1;
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
