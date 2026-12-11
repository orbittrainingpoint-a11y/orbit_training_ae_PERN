import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { TextField } from '../components/fields';

function randomSecret() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default function Settings() {
  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.get('/api/settings').then(setValues);
  }, []);

  function setField(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      await api.put('/api/settings', values);
      setMessage({ type: 'ok', text: 'Saved.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function testWebhook() {
    setTesting(true);
    setMessage(null);
    try {
      await api.post('/api/settings/test-webhook', {});
      setMessage({ type: 'ok', text: 'Test lead sent to the webhook URL — check your CRM/receiver.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setTesting(false);
    }
  }

  if (!values) return <p>Loading…</p>;

  const field = (key, label, hint) => (
    <TextField key={key} label={label} value={values[key]} onChange={(v) => setField(key, v)} hint={hint} />
  );

  return (
    <div>
      <div className="page-header"><h2>Settings</h2></div>

      <div className="card">
        <h4 style={{ marginTop: 0 }}>Business details (site-wide + SEO)</h4>
        <p className="hint" style={{ marginBottom: 16 }}>
          These feed every WhatsApp button, the footer, the contact and privacy pages, llms.txt, and the
          Organization / LocalBusiness structured data Google uses for the knowledge panel and map pack.
          Keep them identical to your Google Business Profile (same name, address, phone) — mismatches
          weaken local rankings. Changes go live within seconds of saving.
        </p>

        <h5>Contact</h5>
        {field('biz_phone', 'Phone (international format)', 'e.g. +971582274991, used for tel: links and schema')}
        {field('biz_phone_display', 'Phone (as displayed)', 'e.g. +971 58 227 4991')}
        {field('biz_whatsapp', 'WhatsApp number', 'Digits only with country code, e.g. 971582274991, used for every wa.me button')}
        {field('biz_landline', 'Landline (international format)', 'e.g. +97148857590')}
        {field('biz_landline_display', 'Landline (as displayed)', 'e.g. +971 4 885 7590')}
        {field('biz_email', 'Email')}

        <h5>Address</h5>
        {field('biz_street', 'Street address', 'e.g. 211, Pinnacle Building, Sheikh Zayed Road')}
        {field('biz_locality', 'Area / locality', 'e.g. Al Barsha 1')}
        {field('biz_region', 'City / emirate', 'e.g. Dubai')}
        {field('biz_postal_code', 'Postal code / PO box')}
        {field('biz_country', 'Country code', 'Two-letter ISO code, e.g. AE')}
        {field('biz_latitude', 'Latitude', 'From Google Maps: right-click your pin to copy coordinates')}
        {field('biz_longitude', 'Longitude')}

        <h5>Opening hours (every day)</h5>
        {field('biz_opens', 'Opens', '24-hour format, e.g. 09:30')}
        {field('biz_closes', 'Closes', '24-hour format, e.g. 21:00')}

        <h5>Social profiles</h5>
        <p className="hint">Shown in the footer and listed as sameAs in structured data, which links your brand entity across platforms. Leave blank to hide.</p>
        {field('social_facebook', 'Facebook URL')}
        {field('social_instagram', 'Instagram URL')}
        {field('social_linkedin', 'LinkedIn URL')}
        {field('social_youtube', 'YouTube URL')}
        {field('social_tiktok', 'TikTok URL')}
        {field('social_x', 'X (Twitter) URL')}

        {message && (
          <div className={message.type === 'error' ? 'error-text' : 'hint'} style={{ marginTop: 8 }}>
            {message.text}
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button className="btn" type="button" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <div className="card">
        <h4 style={{ marginTop: 0 }}>CRM Webhook</h4>
        <p className="hint" style={{ marginBottom: 16 }}>
          Every new lead (contact form, enroll/demo request, job application) is POSTed here as JSON
          the moment it's submitted. Paste in your CRM's webhook URL — from Zapier, Make, HubSpot,
          Zoho, Pipedrive, or any endpoint that accepts a JSON POST — and leads will start flowing
          through automatically. Leave it blank to disable.
        </p>
        <TextField
          label="Webhook URL"
          value={values.crm_webhook_url}
          onChange={(v) => setField('crm_webhook_url', v)}
          hint="Orbit CRM: CRM → Settings → Lead sources → add a Website source, then paste its URL here (https://crm.orbittraining.online/webhooks/website/<token>/)"
        />
        <div className="field">
          <label>Signing secret (optional)</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              value={values.crm_webhook_secret ?? ''}
              onChange={(e) => setField('crm_webhook_secret', e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="button" className="btn" onClick={() => setField('crm_webhook_secret', randomSecret())}>
              Generate
            </button>
          </div>
          <div className="hint">
            If set, every request carries an <code>X-Orbit-Signature</code> header (HMAC-SHA256 of the
            body) so your CRM/receiver can verify the request really came from this site.
          </div>
        </div>

        {message && (
          <div className={message.type === 'error' ? 'error-text' : 'hint'} style={{ marginTop: 8 }}>
            {message.text}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button className="btn" type="button" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button className="btn" type="button" onClick={testWebhook} disabled={testing || !values.crm_webhook_url}>
            {testing ? 'Sending…' : 'Send test webhook'}
          </button>
        </div>
      </div>

      <div className="card">
        <h4 style={{ marginTop: 0 }}>Payload shape</h4>
        <pre style={{ fontSize: 12, overflow: 'auto', background: 'var(--bg-subtle, #f5f6f8)', padding: 12, borderRadius: 6 }}>
{`{
  "name": "...",
  "phone": "...",
  "email": "...",
  "course": "AutoCAD (course name)",
  "message": "<visitor's message>\\n\\nPreferred demo date: Tue, 30 Dec 2026\\nCourse: ...\\nSubmitted from: https://orbittraining.ae/courses/...\\nForm: ...\\nTraffic source: ...",
  "form_name": "orbittraining.ae",
  "page_url": "https://orbittraining.ae/courses/...",
  "submitted_on": "2026-12-11T10:00:00.000Z",
  "meta": {
    "event": "lead.created",
    "site": "orbittraining.ae",
    "lead": { "id", "name", "email", "phone", "courseId", "courseName", "preferredDate",
              "status", "source", "utmSource", "utmMedium", "utmCampaign",
              "referrerType", "pageUrl", "createdAt" },
    "timestamp": 1733000000000
  }
}`}
        </pre>
      </div>
    </div>
  );
}
