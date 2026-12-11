#!/usr/bin/env node
/**
 * Orbit SEO agent — crawls the whole site + competitors, scores content, builds one Excel report
 * and emails it. Usage:
 *   node src/index.js [--no-email] [--no-competitors] [--limit=50]
 * Env is read from apps/api/.env (SMTP, SEO_REPORT_TO, GSC_*, SERPAPI_KEY).
 */
const fs = require('fs');
const path = require('path');

// Minimal .env loader (does not override variables already set)
for (const f of [path.resolve(__dirname, '../../api/.env'), path.resolve(__dirname, '../.env')]) {
  if (!fs.existsSync(f)) continue;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const { crawlSite } = require('./site');
const { analyseDuplicates } = require('./duplicates');
const { crawlCompetitors } = require('./competitors');
const { getRanks } = require('./ranks');
const { buildReport } = require('./report');
const { emailReport } = require('./notify');

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => (args.find((a) => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
const limitArg = args.find((a) => a.startsWith('--limit='));

async function compareWithPrevious(file, log) {
  let before = opt('compare-before');
  if (!before) {
    const dir = path.dirname(file);
    const prev = fs.readdirSync(dir)
      .filter((f) => /^orbit-seo-report-.*\.xlsx$/.test(f) && path.join(dir, f) !== file)
      .map((f) => path.join(dir, f))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    before = prev[0];
  }
  if (!before || !fs.existsSync(before)) { log('No earlier report to compare with'); return null; }
  const out = path.join(path.dirname(file), path.basename(file).replace('orbit-seo-report-', 'orbit-seo-changes-'));
  const cli = [path.join(__dirname, 'compare.js'), `--before=${before}`, `--after=${file}`, `--out=${out}`,
    `--before-label=Before (${path.basename(before).match(/\d{4}-\d{2}-\d{2}/)?.[0] || 'previous'})`, '--after-label=Now'];
  if (opt('changes')) cli.push(`--changes=${opt('changes')}`);
  if (opt('code')) cli.push(`--code=${opt('code')}`);
  require('child_process').execFileSync(process.execPath, cli, { stdio: 'ignore' });
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(out);
  const rows = [];
  wb.getWorksheet('Before vs After').eachRow((r) => rows.push(r.values.slice(1, 5)));
  log(`Change report: ${out} (vs ${path.basename(before)})`);
  return { file: out, rows };
}

(async () => {
  const startedAt = Date.now();
  const log = (...m) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...m);

  log('1/5 Crawling our site');
  let pages = await crawlSite(log);
  if (limitArg) pages = pages.slice(0, Number(limitArg.split('=')[1]));

  log('2/5 Site-wide duplicate / link analysis');
  const dups = analyseDuplicates(pages);

  log('3/5 Competitors');
  const comp = flag('no-competitors') ? { results: [], overview: [], comparisons: [], gaps: [] } : await crawlCompetitors(pages, log);

  log('4/5 Rankings');
  const ranks = await getRanks(log);

  log('5/5 Building report');
  const { file, summary } = await buildReport({ pages, dups, comp, ranks, startedAt });
  log(`Report: ${file}`);
  log(`Score ${summary.avgOverall}/100 · issues C/H/M/L ${Object.values(summary.sevCount).join('/')}`);

  // Before/after: compare with --compare-before=<xlsx>, or by default with the newest earlier
  // report in the same folder, so every email shows what changed since the last audit.
  const comparison = flag('no-compare') ? null : await compareWithPrevious(file, log);

  if (!flag('no-email')) {
    try {
      const r = await emailReport(file, summary, [
        `${dups.nearDup.filter((d) => d.similarity >= 70).length} near-duplicate page pairs, ${dups.dupTitles.length} duplicate titles`,
        ranks.gsc ? 'Live ranks: Google Search Console' : ranks.serp ? 'Live ranks: SerpAPI' : 'Live ranks not connected — see the Weekly Automation sheet',
      ], comparison);
      log(r.sent ? `Emailed to ${r.to}` : `Email skipped: ${r.reason}`);
    } catch (e) {
      log(`Email failed: ${e.message}`);
      process.exitCode = 2;
    }
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
