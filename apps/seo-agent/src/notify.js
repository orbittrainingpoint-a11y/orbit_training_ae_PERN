const path = require('path');
const nodemailer = require('nodemailer');

// Same SMTP settings as the lead alerts (apps/api/.env).
async function emailReport(file, summary, extraLines = []) {
  const { SMTP_HOST = 'smtp.gmail.com', SMTP_PORT = '465', SMTP_USER, SMTP_PASS } = process.env;
  const to = process.env.SEO_REPORT_TO || process.env.LEAD_NOTIFY_TO;
  if (!SMTP_USER || !SMTP_PASS || !to) return { sent: false, reason: 'SMTP_USER/SMTP_PASS or SEO_REPORT_TO/LEAD_NOTIFY_TO not set' };
  const t = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  const { pages, avgOverall, sevCount, last } = summary;
  const delta = last ? ` (${avgOverall - last.avgOverall >= 0 ? '+' : ''}${avgOverall - last.avgOverall} vs last week)` : '';
  const html = `
    <h2 style="font-family:Arial">Weekly SEO report — orbittraining.ae</h2>
    <table style="font-family:Arial;font-size:14px;border-collapse:collapse">
      <tr><td style="padding:4px 12px 4px 0">Pages crawled</td><td><b>${pages}</b></td></tr>
      <tr><td style="padding:4px 12px 4px 0">Average SEO score</td><td><b>${avgOverall}/100</b>${delta}</td></tr>
      <tr><td style="padding:4px 12px 4px 0">Critical / High / Medium / Low</td><td><b>${sevCount.Critical} / ${sevCount.High} / ${sevCount.Medium} / ${sevCount.Low}</b></td></tr>
    </table>
    ${extraLines.length ? `<ul style="font-family:Arial;font-size:14px">${extraLines.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}
    <p style="font-family:Arial;font-size:14px">Full details are in the attached Excel workbook — start with the <b>Summary</b> and <b>Action Plan</b> sheets.</p>`;
  await t.sendMail({
    from: { name: 'Orbit SEO Agent', address: SMTP_USER },
    to,
    subject: `SEO weekly report — score ${avgOverall}/100${delta} — ${sevCount.Critical} critical issues`,
    html,
    attachments: [{ filename: path.basename(file), path: file }],
  });
  return { sent: true, to };
}

module.exports = { emailReport };
