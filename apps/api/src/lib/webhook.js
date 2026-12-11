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
 * Fires a signed JSON POST to whatever CRM webhook URL is configured in
 * Settings (admin-editable, no code deploy needed). No-ops silently if no URL
 * is set yet — same "best-effort side effect" pattern as sendFacebookLeadEvent,
 * so a slow/unreachable CRM never blocks or fails the actual lead submission.
 */
async function sendLeadWebhook(lead) {
  const url = await getSetting('crm_webhook_url');
  if (!url) return;

  const secret = await getSetting('crm_webhook_secret');
  const payload = JSON.stringify({ event: 'lead.created', data: lead, timestamp: Date.now() });
  const headers = { 'Content-Type': 'application/json' };
  if (secret) {
    headers['X-Orbit-Signature'] = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  const res = await fetch(url, { method: 'POST', headers, body: payload });
  if (!res.ok) throw new Error(`CRM webhook responded ${res.status}`);
}

module.exports = { getSetting, setSetting, sendLeadWebhook };
