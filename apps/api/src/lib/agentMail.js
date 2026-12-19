const nodemailer = require('nodemailer');

// Emails about marketing-agent activity (page change proposals, blog drafts, the evening digest).
// Sent from the same SMTP account as the lead alerts. The recipient comes ONLY from the server's
// AGENT_NOTIFY_TO setting, never from anything an agent sends, so agents cannot email anyone else.
//   AGENT_NOTIFY_TO   e.g. er.mukeshraiya@gmail.com (comma-separated allowed); unset = no emails
const { SMTP_HOST = 'smtp.gmail.com', SMTP_PORT = '465', SMTP_USER, SMTP_PASS } = process.env;
const ADMIN_URL = process.env.ADMIN_URL || 'https://admin.orbittraining.ae';
const SITE_URL = process.env.SITE_URL || 'https://orbittraining.ae';

let transporter;
const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  return transporter;
};

const configured = () => Boolean(SMTP_USER && SMTP_PASS && process.env.AGENT_NOTIFY_TO);

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = (html) => String(html ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/** Sends one email to AGENT_NOTIFY_TO. Never throws: an email failure must not undo the agent's work. */
async function sendAgentMail({ subject, html, text }) {
  if (!configured()) return false;
  try {
    await getTransporter().sendMail({
      from: { name: 'Orbit Marketing Agents', address: SMTP_USER },
      to: process.env.AGENT_NOTIFY_TO,
      subject: String(subject).slice(0, 200),
      text,
      html: `<div style="font-family:Arial,sans-serif;max-width:680px;color:#1f2937">${html}</div>`,
    });
    return true;
  } catch (err) {
    console.error('Agent email failed:', err.message);
    return false;
  }
}

const block = (label, body) => `<p style="margin:14px 0 4px;color:#6b7280;font-size:12px;text-transform:uppercase">${label}</p><div style="border:1px solid #e5e7eb;border-radius:6px;padding:10px 12px">${body}</div>`;

/** Renders a proposal's before/after for email (plain text of any HTML, so nothing runs in the mail client). */
function proposalBody(p) {
  const fmt = (v) => {
    if (v === null || v === undefined || v === '') return '<em>(empty)</em>';
    if (Array.isArray(v?.faqs)) return v.faqs.map((f) => `<p><b>Q: ${esc(f.question)}</b><br>A: ${esc(strip(f.answer))}</p>`).join('');
    if (typeof v?.html === 'string') return esc(strip(v.html));
    if (typeof v?.text === 'string') return esc(v.text);
    return esc(JSON.stringify(v));
  };
  return [
    p.current !== undefined && p.kind === 'meta_description' ? block('Now', fmt(p.current)) : '',
    block(p.kind === 'meta_description' ? 'Proposed' : 'To be added', fmt(p.proposed)),
  ].join('');
}

const pageUrl = (p) => `${SITE_URL}${p.targetType === 'course' ? '/courses/' : '/blog/'}${p.targetSlug}`;

async function mailProposal(p) {
  const review = `${ADMIN_URL}/proposals`;
  const html = `
    <h2 style="margin:0 0 6px">Page change waiting for your approval</h2>
    <p style="margin:0 0 4px"><b>${esc(p.summary)}</b></p>
    <p style="margin:0;color:#6b7280">Page: <a href="${esc(pageUrl(p))}">${esc(pageUrl(p))}</a> · Agent: ${esc(p.agent)}</p>
    ${p.reason ? block('Why', esc(p.reason)) : ''}
    ${proposalBody(p)}
    <p style="margin-top:18px"><a href="${review}" style="background:#1a7f4b;color:#fff;padding:9px 16px;border-radius:6px;text-decoration:none">Review in the admin</a></p>
    <p style="color:#6b7280;font-size:12px">Nothing changes on the website until you approve it.</p>`;
  const text = `Page change waiting for your approval\n\n${p.summary}\nPage: ${pageUrl(p)}\nAgent: ${p.agent}\n${p.reason ? `\nWhy: ${p.reason}\n` : ''}\nReview: ${review}\nNothing changes on the website until you approve it.`;
  return sendAgentMail({ subject: `[Approve?] ${p.summary}`, html, text });
}

async function mailBlogDraft(post, agent = 'blog-writer') {
  const link = `${ADMIN_URL}/blog/${post.id}`;
  const html = `
    <h2 style="margin:0 0 6px">New blog draft for review</h2>
    <p style="margin:0 0 4px"><b>${esc(post.title)}</b></p>
    <p style="margin:0;color:#6b7280">Address when published: ${esc(SITE_URL)}/blog/${esc(post.slug)} · Agent: ${esc(agent)}</p>
    ${post.excerpt ? block('Summary', esc(post.excerpt)) : ''}
    <p style="margin-top:18px"><a href="${link}" style="background:#1a7f4b;color:#fff;padding:9px 16px;border-radius:6px;text-decoration:none">Open the draft</a></p>
    <p style="color:#6b7280;font-size:12px">It is saved unpublished. Review it, then publish or schedule it in the admin.</p>`;
  const text = `New blog draft for review: ${post.title}\nAddress when published: ${SITE_URL}/blog/${post.slug}\nOpen: ${link}\nIt is saved unpublished.`;
  return sendAgentMail({ subject: `[Blog draft] ${post.title}`, html, text });
}

module.exports = { sendAgentMail, mailProposal, mailBlogDraft, configured, esc, strip, block, pageUrl, ADMIN_URL, SITE_URL };
