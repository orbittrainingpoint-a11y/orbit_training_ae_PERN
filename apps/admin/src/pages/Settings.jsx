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

  // Saves first so the test always uses what's on screen, then sends one test lead of that form type.
  async function testWebhook(type = 'demo') {
    setTesting(type);
    setMessage(null);
    try {
      await api.put('/api/settings', values);
      const r = await api.post('/api/settings/test-webhook', { type });
      setMessage({ type: 'ok', text: `Saved, and a "${r.label}" test lead was sent — check your CRM.` });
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
        <p className="hint" style={{ marginBottom: 12 }}>
          <b>Orbit CRM:</b> each form type below can go to its own CRM lead source, so the CRM shows
          exactly which form a lead came from. In the CRM open <i>Settings → Lead Sources → Website</i>,
          copy that source's webhook URL (https://crm.orbittraining.online/webhooks/website/…/) and paste it
          next to the matching form. Any form left blank uses the default URL; if that's blank too, that
          form's leads aren't sent to the CRM (they're still saved here and emailed).
        </p>
        {(values.form_types || []).map((f) => (
          <div key={f.key} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <TextField
                label={`${f.label} → webhook URL`}
                value={values[`crm_webhook_url_${f.key}`]}
                onChange={(v) => setField(`crm_webhook_url_${f.key}`, v)}
                hint={f.hint}
              />
            </div>
            <button
              type="button"
              className="btn"
              style={{ marginBottom: 22 }}
              onClick={() => testWebhook(f.key)}
              disabled={!!testing || !(values[`crm_webhook_url_${f.key}`] || values.crm_webhook_url)}
            >
              {testing === f.key ? 'Sending…' : 'Test'}
            </button>
          </div>
        ))}
        <TextField
          label="Default webhook URL (used for any form type left blank above)"
          value={values.crm_webhook_url}
          onChange={(v) => setField('crm_webhook_url', v)}
          hint="Optional. Also works with Zapier / Make / any endpoint that accepts a JSON POST."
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
