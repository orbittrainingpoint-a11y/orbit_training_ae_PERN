#!/usr/bin/env node
/**
 * Before/after change report.
 *   node src/compare.js --before=<report.xlsx> --after=<report.xlsx> --changes=<changes.json> [--code=<code-changes.json>] --out=<file.xlsx> [--before-label=..] [--after-label=..]
 * Reads two SEO agent workbooks (All Pages + Summary sheets) and the content-fix log, and writes
 * one workbook: KPI deltas, per-page score changes, every content change, every code change.
 */
const fs = require('fs');
const ExcelJS = require('exceljs');

const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);

async function readReport(file) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = wb.getWorksheet('All Pages');
  const head = ws.getRow(1).values.map((v) => String(v || ''));
  const col = (name) => head.indexOf(name);
  const pages = new Map();
  ws.eachRow((r, i) => {
    if (i === 1) return;
    const v = r.values;
    const path = String(v[col('URL')] || '').replace(/^https?:\/\/[^/]+/, '') || '/';
    pages.set(path, {
      type: v[col('Type')], overall: v[col('Overall')], content: v[col('Content')], onpage: v[col('On-page')], eeat: v[col('E-E-A-T')], ai: v[col('AI')],
      issues: String(v[col('Crit/High/Med/Low')] || '0/0/0/0').split('/').map(Number), inlinks: v[col('Inlinks (all)')], title: v[col('Title')], h1: v[col('H1')],
    });
  });
  const kpi = {};
  wb.getWorksheet('Summary').eachRow((r) => { const [k, val] = [r.values[1], r.values[2]]; if (typeof k === 'string' && val !== undefined && val !== null) kpi[k] = val; });
  const dupHead = wb.getWorksheet('Duplicate Headings');
  kpi['Headings repeated on 20+ pages'] = 0;
  dupHead.eachRow((r, i) => { if (i > 1 && Number(r.values[3]) >= 20) kpi['Headings repeated on 20+ pages'] += 1; });
  return { pages, kpi };
}

function style(ws) {
  const h = ws.getRow(1);
  h.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  if (ws.rowCount > 1) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
}
const fill = (cell, d) => { if (typeof d === 'number' && d) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: d > 0 ? 'FFD4EDDA' : 'FFF8D7DA' } }; };

(async () => {
  const before = await readReport(arg('before'));
  const after = await readReport(arg('after'));
  const changes = arg('changes') && fs.existsSync(arg('changes')) ? JSON.parse(fs.readFileSync(arg('changes'), 'utf8')).changes : [];
  const code = arg('code') && fs.existsSync(arg('code')) ? JSON.parse(fs.readFileSync(arg('code'), 'utf8')) : [];
  const wb = new ExcelJS.Workbook();

  // Summary
  const s = wb.addWorksheet('Before vs After', { properties: { tabColor: { argb: 'FF54CA84' } } });
  s.columns = [{ header: 'Metric', width: 46 }, { header: arg('before-label') || 'Before', width: 20 }, { header: arg('after-label') || 'After', width: 20 }, { header: 'Change', width: 12 }];
  const avg = (m, k, t) => { const xs = [...m.values()].filter((p) => (!t || p.type === t) && typeof p[k] === 'number').map((p) => p[k]); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0; };
  const rows = [
    ['Average SEO score (all pages)', before.kpi['Average SEO score (0–100)'], after.kpi['Average SEO score (0–100)']],
    ['Critical issues', before.kpi['Critical issues'], after.kpi['Critical issues'], true],
    ['High issues', before.kpi['High issues'], after.kpi['High issues'], true],
    ['Medium issues', before.kpi['Medium issues'], after.kpi['Medium issues'], true],
    ['Low issues', before.kpi['Low issues'], after.kpi['Low issues'], true],
    ['Orphan pages', before.kpi['Orphan pages'], after.kpi['Orphan pages'], true],
    ['Duplicate titles (groups)', before.kpi['Duplicate titles (groups)'], after.kpi['Duplicate titles (groups)'], true],
    ['Duplicate H1 (groups)', before.kpi['Duplicate H1 (groups)'], after.kpi['Duplicate H1 (groups)'], true],
    ['Keyword cannibalisation groups', before.kpi['Keyword cannibalisation groups'], after.kpi['Keyword cannibalisation groups'], true],
    ['Headings repeated on 20+ pages', before.kpi['Headings repeated on 20+ pages'], after.kpi['Headings repeated on 20+ pages'], true],
    ['Pages crawled', before.kpi['Pages crawled'], after.kpi['Pages crawled']],
    ...['Course', 'Arabic course', 'Blog', 'News', 'Page'].flatMap((t) => [
      [`${t} pages — avg overall score`, avg(before.pages, 'overall', t), avg(after.pages, 'overall', t)],
      [`${t} pages — avg AI/Gemini score`, avg(before.pages, 'ai', t), avg(after.pages, 'ai', t)],
    ]),
  ];
  for (const [k, b, a, lowerIsBetter] of rows) {
    const d = typeof a === 'number' && typeof b === 'number' ? a - b : '';
    const r = s.addRow([k, b, a, d]);
    fill(r.getCell(4), typeof d === 'number' ? (lowerIsBetter ? -d : d) : 0);
  }
  style(s);

  // Per-page
  const p = wb.addWorksheet('Page Score Changes');
  p.columns = [
    { header: 'Page', width: 60 }, { header: 'Type', width: 13 }, { header: 'Overall before', width: 9 }, { header: 'Overall after', width: 9 }, { header: 'Δ', width: 6 },
    { header: 'AI before', width: 8 }, { header: 'AI after', width: 8 }, { header: 'Issues C/H/M/L before', width: 12 }, { header: 'Issues C/H/M/L after', width: 12 }, { header: 'Inlinks before', width: 8 }, { header: 'Inlinks after', width: 8 }, { header: 'Title after', width: 60 }, { header: 'H1 after', width: 50 },
  ];
  const paths = new Set([...before.pages.keys(), ...after.pages.keys()]);
  const list = [...paths].map((k) => ({ k, b: before.pages.get(k), a: after.pages.get(k) })).sort((x, y) => ((y.a?.overall ?? 0) - (y.b?.overall ?? 0)) - ((x.a?.overall ?? 0) - (x.b?.overall ?? 0)));
  for (const { k, b, a } of list) {
    const d = a && b ? a.overall - b.overall : '';
    const r = p.addRow([k, (a || b).type, b ? b.overall : 'new page', a ? a.overall : 'removed', d, b?.ai, a?.ai, b ? b.issues.join('/') : '', a ? a.issues.join('/') : '', b?.inlinks, a?.inlinks, a?.title, a?.h1]);
    fill(r.getCell(5), d);
  }
  style(p);

  // Content changes
  const c = wb.addWorksheet('Content Changes (DB)');
  c.columns = [{ header: 'Change', width: 28 }, { header: 'Page', width: 60 }, { header: 'Field', width: 16 }, { header: 'Before / anchor text', width: 60 }, { header: 'After / link target', width: 60 }];
  changes.forEach((x) => c.addRow([x.kind, x.record, x.field, String(x.before ?? ''), String(x.after ?? '')]));
  style(c);

  // Code changes
  const cc = wb.addWorksheet('Code Changes');
  cc.columns = [{ header: 'Area', width: 24 }, { header: 'File(s)', width: 50 }, { header: 'What changed', width: 90 }, { header: 'Issue it fixes', width: 60 }];
  code.forEach((x) => { const r = cc.addRow([x.area, x.files, x.what, x.fixes]); r.alignment = { wrapText: true, vertical: 'top' }; });
  style(cc);

  await wb.xlsx.writeFile(arg('out'));
  console.log(`Change report: ${arg('out')}`);
})().catch((e) => { console.error(e); process.exit(1); });
