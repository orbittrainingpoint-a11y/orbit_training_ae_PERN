const crypto = require('crypto');

const PIXEL_ID = process.env.FB_PIXEL_ID;
const ACCESS_TOKEN = process.env.FB_CAPI_ACCESS_TOKEN;

function hash(value) {
  if (!value) return undefined;
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

/**
 * Server-side mirror of the Facebook Pixel "Lead" event, so conversions are
 * still tracked for users with blockers/ITP that would drop the client-side pixel.
 */
async function sendFacebookLeadEvent(lead) {
  if (!PIXEL_ID || !ACCESS_TOKEN) return;

  const payload = {
    data: [
      {
        event_name: 'Lead',
        event_time: Math.floor(Date.now() / 1000),
        action_source: 'website',
        event_source_url: lead.pageUrl || undefined,
        user_data: {
          em: lead.email ? [hash(lead.email)] : undefined,
          ph: lead.phone ? [hash(lead.phone)] : undefined,
        },
        custom_data: {
          lead_source: lead.source,
          referrer_type: lead.referrerType,
        },
      },
    ],
  };

  await fetch(`https://graph.facebook.com/v19.0/${PIXEL_ID}/events?access_token=${ACCESS_TOKEN}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

module.exports = { sendFacebookLeadEvent };
