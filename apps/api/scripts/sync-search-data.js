/**
 * Daily search-data job (cron): pulls Google Search Console and Bing Webmaster data, then
 * saves the "search-insights" report shown in the admin under Analytics > Insights.
 *   cd apps/api && node scripts/sync-search-data.js [--no-sync] [--no-report]
 * The first GSC run backfills about 16 months, which can take several minutes.
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');
const { syncSearchData, buildInsights, gscConfigured, bingConfigured } = require('../src/lib/searchData');

const flag = (n) => process.argv.includes(`--${n}`);

async function main() {
  const t = new Date().toISOString();
  if (!gscConfigured() && !bingConfigured()) {
    console.log(`${t} no search credentials yet (GSC_SERVICE_ACCOUNT_JSON / BING_WEBMASTER_API_KEY); nothing to do`);
    return;
  }
  if (!flag('no-sync')) console.log(`${t} sync`, JSON.stringify(await syncSearchData()));
  if (!flag('no-report')) {
    for (const source of ['gsc', 'bing']) {
      const report = await buildInsights(source, 28).catch((e) => { console.log(`  ${source} insights failed: ${e.message}`); return null; });
      if (!report) continue;
      const agent = source === 'gsc' ? 'search-insights' : 'search-insights-bing';
      await prisma.marketingReport.create({ data: { ...report, agent, title: `${source === 'gsc' ? 'Google' : 'Bing'} ${report.title}` } });
      console.log(`  ${agent}: ${report.summary}`);
    }
  }
}

main().then(() => process.exit(0)).catch((e) => { console.error(new Date().toISOString(), e); process.exit(1); });
