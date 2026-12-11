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
    lead.source && `Form: ${lead.source}`,
    traffic && `Traffic source: ${traffic}`,
  ].filter(Boolean).join('\n');
  const message = [lead.message && String(lead.message).trim(), details].filter(Boolean).join('\n\n');

  return {
    name: lead.name || '',
    phone: lead.phone || '',
    email: lead.email || '',
    course: course?.name || '',
    message,
    form_name: 'orbittraining.ae',
    page_url: lead.pageUrl || '',
    submitted_on: new Date(lead.createdAt || Date.now()).toISOString(),
    meta: {
      event: 'lead.created',
      site: 'orbittraining.ae',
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
  const url = await getSetting('crm_webhook_url');
  if (!url) return;

  const secret = await getSetting('crm_webhook_secret');
  const payload = JSON.stringify(await buildLeadPayload(lead));
  const headers = { 'Content-Type': 'application/json' };
  if (secret) {
    headers['X-Orbit-Signature'] = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  const res = await fetch(url, { method: 'POST', headers, body: payload, signal: AbortSignal.timeout(15000) });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`CRM webhook responded ${res.status} ${body.slice(0, 200)}`);
  }
}

module.exports = { getSetting, setSetting, sendLeadWebhook, buildLeadPayload };
