const nodemailer = require('nodemailer');
const { prisma } = require('@orbit/db');

// New-lead email alerts. Configured entirely from env so credentials never live in code:
//   SMTP_USER / SMTP_PASS     sending account (for Gmail: the address + a 16-char App Password)
//   SMTP_HOST / SMTP_PORT     default smtp.gmail.com:465
//   LEAD_NOTIFY_TO            comma-separated recipients
// If SMTP_USER, SMTP_PASS or LEAD_NOTIFY_TO is missing, alerts are skipped (lead is still saved).
const {
  SMTP_HOST = 'smtp.gmail.com',
  SMTP_PORT = '465',
  SMTP_USER,
  SMTP_PASS,
  LEAD_NOTIFY_TO,
  LEAD_NOTIFY_FROM_NAME = 'Orbit Training Website',
  ADMIN_URL = 'https://admin.orbittraining.ae',
} = process.env;

let transporter;
function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  return transporter;
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const dubai = (d) => new Date(d).toLocaleString('en-GB', {
  timeZone: 'Asia/Dubai', dateStyle: 'medium', timeStyle: 'short',
});
const dubaiDate = (d) => new Date(d).toLocaleDateString('en-GB', {
  timeZone: 'Asia/Dubai', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
});

async function sendLeadEmail(lead) {
  if (!SMTP_USER || !SMTP_PASS || !LEAD_NOTIFY_TO) return;

  const course = lead.courseId
    ? await prisma.course.findUnique({ where: { id: lead.courseId }, select: { name: true } }).catch(() => null)
    : null;

  const phoneDigits = String(lead.phone || '').replace(/\D/g, '');
  // [label, plain-text value, optional html override]
  const rows = [
    ['Name', lead.name],
    ['Phone', lead.phone, lead.phone && `<a href="tel:${esc(lead.phone)}">${esc(lead.phone)}</a>${phoneDigits ? ` &middot; <a href="https://wa.me/${phoneDigits}">WhatsApp</a>` : ''}`],
    ['Email', lead.email, lead.email && `<a href="mailto:${esc(lead.email)}">${esc(lead.email)}</a>`],
    ['Course', course?.name],
    ['Preferred demo date', lead.preferredDate && dubaiDate(lead.preferredDate)],
    ['Message', lead.message, lead.message && esc(lead.message).replace(/\n/g, '<br>')],
    ['Submitted from', lead.pageUrl, lead.pageUrl && `<a href="${esc(lead.pageUrl)}">${esc(lead.pageUrl)}</a>`],
    ['Form', lead.source],
    ['Came from', [lead.referrerType, lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(' / ')],
    ['Submitted', dubai(lead.createdAt || Date.now())],
  ].filter(([, v]) => v);

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px">
    <h2 style="margin:0 0 12px;color:#1a7f4b">New lead: ${esc(lead.name)}</h2>
    <table cellpadding="8" style="border-collapse:collapse;width:100%">
      ${rows.map(([k, v, h]) => `<tr><td style="border-bottom:1px solid #eee;color:#666;white-space:nowrap;vertical-align:top"><b>${k}</b></td><td style="border-bottom:1px solid #eee">${h || esc(v)}</td></tr>`).join('')}
    </table>
    <p style="margin-top:16px"><a href="${ADMIN_URL}/leads">Open leads in the admin</a></p>
  </div>`;

  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nAdmin: ${ADMIN_URL}/leads`;

  const subject = `New lead: ${lead.name}${course?.name ? ` - ${course.name}` : ''}${lead.preferredDate ? ` (demo ${dubaiDate(lead.preferredDate)})` : ''}`;

  await getTransporter().sendMail({
    from: { name: LEAD_NOTIFY_FROM_NAME, address: SMTP_USER },
    to: LEAD_NOTIFY_TO,
    replyTo: lead.email || undefined,
    subject,
    text,
    html,
  });
}

module.exports = { sendLeadEmail };
