const crypto = require('crypto');
const { prisma } = require('@orbit/db');

async function getSetting(key) {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value || null;
}

async function setSetting(key, value) {
  return prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

/**
 * Form types, so each can go to its own CRM lead-source webhook ("Book Demo", "Download
 * Brochure", ...) and the CRM shows exactly which form a lead came from. Each type's URL is
 * the setting `crm_webhook_url_<key>`; a blank one falls back to the default `crm_webhook_url`.
 */
const FORM_TYPES = [
  { key: 'demo', label: 'Book Demo', hint: 'Free-demo buttons & the course-page demo form' },
  { key: 'brochure', label: 'Download Brochure', hint: 'Brochure download buttons' },
  { key: 'enroll', label: 'Enroll Now', hint: 'Enroll / certificate buttons' },
  { key: 'contact', label: 'Contact / General enquiry', hint: 'Contact page form & generic popups' },
  { key: 'corporate', label: 'Corporate Training', hint: 'For-corporate quote form' },
  { key: 'job', label: 'Job Application', hint: 'Career page "Apply Now" forms' },
];

// Map a lead's `source` string (set by each form on the site) to a form type.
function formTypeFor(source = '') {
  const s = String(source).toLowerCase();
  if (s.startsWith('brochure')) return 'brochure';
  if (s.startsWith('enroll')) return 'enroll';
  if (s.startsWith('course:job:')) return 'job';
  if (s.startsWith('course:corporate')) return 'corporate';
  if (s.startsWith('demo') || s.startsWith('trainer:') || s.includes('book_demo') || s.startsWith('course:')) return 'demo';
  return 'contact'; // contact-query, contact-page, popup, anything new
}

async function webhookUrlFor(lead) {
  const type = formTypeFor(lead.source);
  return { type, url: (await getSetting(`crm_webhook_url_${type}`)) || (await getSetting('crm_webhook_url')) };
}

const dubaiDate = (d) => new Date(d).toLocaleDateString('en-GB', {
  timeZone: 'Asia/Dubai', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
});

/**
 * Payload shape: a FLAT form-style body, the same shape a WordPress/Elementor form posts,
 * so the Orbit CRM's existing "Website" lead-source webhook
 * (crm.orbittraining.online/webhooks/website/<token>/) parses it without any CRM change:
 *   name / phone / email / course  -> the CRM's matching lead fields (course is fuzzy-matched)
 *   message                        -> the CRM lead's comments, so staff see demo date, page, source
 *   form_name / page_url / submitted_on -> metadata keys the CRM ignores as form fields
 *   meta                           -> full structured lead for any other receiver (CRM skips "meta")
 */
async function buildLeadPayload(lead) {
  const formType = FORM_TYPES.find((f) => f.key === formTypeFor(lead.source));
  const course = lead.courseName
    ? { name: lead.courseName }
    : lead.courseId
      ? await prisma.course.findUnique({ where: { id: lead.courseId }, select: { name: true } }).catch(() => null)
      : null;

  const traffic = [lead.referrerType, lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(' / ');
  const details = [
    lead.preferredDate && `Preferred demo date: ${dubaiDate(lead.preferredDate)}`,
    course?.name && `Course: ${course.name}`,
    lead.pageUrl && `Submitted from: ${lead.pageUrl}`,
    `Form: ${formType.label}${lead.source ? ` (${lead.source})` : ''} - orbittraining.ae`,
    traffic && `Traffic source: ${traffic}`,
  ].filter(Boolean).join('\n');
  const message = [lead.message && String(lead.message).trim(), details].filter(Boolean).join('\n\n');

  return {
    name: lead.name || '',
    phone: lead.phone || '',
    email: lead.email || '',
    course: course?.name || '',
    message,
    form_name: formType.label,
    page_url: lead.pageUrl || '',
    submitted_on: new Date(lead.createdAt || Date.now()).toISOString(),
    meta: {
      event: 'lead.created',
      site: 'orbittraining.ae',
      formType: formType.key,
      lead: { ...lead, courseName: course?.name || null },
      timestamp: Date.now(),
    },
  };
}

/**
 * Fires a signed JSON POST to whatever CRM webhook URL is configured in
 * Settings (admin-editable, no code deploy needed). No-ops silently if no URL
 * is set yet — same "best-effort side effect" pattern as sendFacebookLeadEvent,
 * so a slow/unreachable CRM never blocks or fails the actual lead submission.
 */
async function sendLeadWebhook(lead) {
  const { url } = await webhookUrlFor(lead);
  if (!url) return;

  const secret = await getSetting('crm_webhook_secret');
  const payload = JSON.stringify(await buildLeadPayload(lead));
  const headers = { 'Content-Type': 'application/json' };
  if (secret) {
    headers['X-Orbit-Signature'] = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  // Follow redirects ourselves: a plain fetch turns a POST into a GET on 301/302, which would
  // silently drop the lead (the CRM 301s http:// -> https://, and its copied URLs are http://).
  let target = url;
  let res;
  for (let hop = 0; hop < 3; hop += 1) {
    res = await fetch(target, {
      method: 'POST', headers, body: payload, redirect: 'manual', signal: AbortSignal.timeout(15000),
    });
    const next = res.headers.get('location');
    if (![301, 302, 303, 307, 308].includes(res.status) || !next) break;
    target = new URL(next, target).toString();
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`CRM webhook responded ${res.status} ${body.slice(0, 200)}`);
  }
}

module.exports = {
  getSetting, setSetting, sendLeadWebhook, buildLeadPayload, FORM_TYPES, formTypeFor, webhookUrlFor,
};
