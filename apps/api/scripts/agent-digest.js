/**
 * Evening email (cron, 20:00 Dubai) to AGENT_NOTIFY_TO: everything the marketing agents did in the
 * last 24 hours: reports, page change proposals (and what is still waiting), blog drafts.
 * Usage: node scripts/agent-digest.js [--hours 24] [--dry]   (--dry prints instead of sending)
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');
const { sendAgentMail, configured, esc, ADMIN_URL, SITE_URL } = require('../src/lib/agentMail');

const hours = process.argv.includes('--hours') ? Number(process.argv[process.argv.indexOf('--hours') + 1]) : 24;
const dry = process.argv.includes('--dry');
const since = new Date(Date.now() - hours * 3600e3);
const dubai = (d) => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const pathOf = (p) => `${p.targetType === 'course' ? '/courses/' : '/blog/'}${p.targetSlug}`;

(async () => {
  const [reports, proposals, decided, waiting, drafts] = await Promise.all([
    prisma.marketingReport.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'asc' }, select: { agent: true, title: true, summary: true, createdAt: true } }),
    prisma.pageProposal.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'asc' } }),
    prisma.pageProposal.findMany({ where: { decidedAt: { gte: since }, status: { in: ['approved', 'rejected'] } }, orderBy: { decidedAt: 'asc' } }),
    prisma.pageProposal.count({ where: { status: 'pending' } }),
    prisma.blogPost.findMany({ where: { createdAt: { gte: since }, isPublished: false }, select: { id: true, title: true, slug: true } }),
  ]);
  if (!reports.length && !proposals.length && !decided.length && !drafts.length && !waiting) {
    console.log('agent digest: nothing to report');
    return process.exit(0);
  }
  const h3 = (t) => `<h3 style="margin:22px 0 8px;font-size:16px">${t}</h3>`;
  const li = (items) => `<ul style="padding-left:18px;margin:0">${items.join('')}</ul>`;
  const parts = [
    `<h2 style="margin:0 0 4px">Marketing agents: last ${hours} hours</h2>`,
    `<p style="margin:0;color:#6b7280">${reports.length} report(s) · ${proposals.length} new page change(s) · ${drafts.length} blog draft(s) · <b>${waiting} waiting for your approval</b></p>`,
  ];
  if (waiting) parts.push(`<p style="margin:16px 0"><a href="${ADMIN_URL}/proposals" style="background:#1a7f4b;color:#fff;padding:9px 16px;border-radius:6px;text-decoration:none">Review ${waiting} page change(s)</a></p>`);
  if (proposals.length) {
    parts.push(h3('New page changes proposed'), li(proposals.map((p) => `<li style="margin:4px 0"><b>${esc(p.summary)}</b> <span style="color:#6b7280">(${esc(pathOf(p))}, ${esc(p.agent)}, ${p.status})</span></li>`)));
  }
  if (decided.length) {
    parts.push(h3('Decided'), li(decided.map((p) => `<li style="margin:4px 0">${p.status === 'approved' ? 'Approved, now live' : 'Rejected'}: ${esc(p.summary)} <span style="color:#6b7280">(${esc(pathOf(p))})</span></li>`)));
  }
  if (drafts.length) {
    parts.push(h3('Blog drafts waiting for review'), li(drafts.map((d) => `<li style="margin:4px 0"><a href="${ADMIN_URL}/blog/${d.id}">${esc(d.title)}</a> <span style="color:#6b7280">(${esc(SITE_URL)}/blog/${esc(d.slug)})</span></li>`)));
  }
  if (reports.length) {
    parts.push(h3('Reports'), li(reports.map((r) => `<li style="margin:6px 0"><b>${esc(r.agent)}</b> · ${esc(r.title)} <span style="color:#6b7280">${dubai(r.createdAt)}</span>${r.summary ? `<br><span style="color:#4b5563">${esc(String(r.summary).slice(0, 300))}</span>` : ''}</li>`)));
    parts.push(`<p style="margin-top:12px"><a href="${ADMIN_URL}/analytics">Open the reports in the admin (Analytics, Agent reports)</a></p>`);
  }
  const html = parts.join('\n');
  const text = html.replace(/<li[^>]*>/g, '- ').replace(/<br>|<\/(p|li|h2|h3)>/g, '\n').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
  const subject = `Agents today: ${proposals.length} page change(s), ${drafts.length} draft(s), ${reports.length} report(s)${waiting ? `, ${waiting} waiting` : ''}`;
  if (dry || !configured()) {
    console.log(`${dry ? 'DRY RUN' : 'NOT SENT (AGENT_NOTIFY_TO or SMTP not set)'}: ${subject}\n\n${text}`);
    return process.exit(0);
  }
  const ok = await sendAgentMail({ subject, html, text });
  console.log(`agent digest: ${ok ? 'sent' : 'FAILED'}: ${subject}`);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
