# Analytics and ad tracking

Client-side events live in `lib/tracking/` and are loaded from `components/RootShell.jsx`. Existing live IDs stay in environment variables; nothing is hardcoded.

## What fires today

| User action | Meta Pixel | GA4 | GTM `dataLayer` |
|---|---|---|---|
| Page view | `PageView` (after cookie accept) | `config` page_view | GTM default |
| Course detail (EN `/courses/[slug]`, AR `/ar/courses/[slug]`) | `ViewContent` | `view_item` | `view_item` |
| WhatsApp click | `Contact` | `whatsapp_click` | `whatsapp_click` |
| Phone (`tel:`) click | `Contact` | `phone_click` | `phone_click` |
| Lead form submit | `Lead` | `generate_lead` | `generate_lead` |

Lead events fire on successful form submit, then the visitor is sent to `/thank-you`. Reloading `/thank-you` does not fire `Lead` again.

WhatsApp and phone payloads include `page_path`, `channel`, and `course_name` when the click happens on a course page.

## Cookie consent

The banner offers **Accept all** and **Essential only**. The choice is stored in `localStorage` and a cookie (`orbit_consent`).

- Default Google Consent Mode v2 state is denied until the visitor accepts.
- Meta Pixel, Clarity, TikTok, LinkedIn, and Snapchat load only after **Accept all**.
- First-party click counts posted to `/api/events` still run; they do not use advertising cookies.

## Environment variables

Required for the current live setup (already deployed):

- `NEXT_PUBLIC_FB_PIXEL_ID`
- `NEXT_PUBLIC_GA4_ID`
- `NEXT_PUBLIC_GTM_ID`
- `NEXT_PUBLIC_CLARITY_ID`

Optional — leave unset until the account exists:

- `NEXT_PUBLIC_GOOGLE_ADS_ID` (`AW-...`)
- `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL` (lead conversion label)
- `NEXT_PUBLIC_TIKTOK_PIXEL_ID`
- `NEXT_PUBLIC_LINKEDIN_PARTNER_ID`
- `NEXT_PUBLIC_LINKEDIN_LEAD_CONVERSION_ID` (optional LinkedIn conversion)
- `NEXT_PUBLIC_LINKEDIN_CONTACT_CONVERSION_ID` (optional LinkedIn conversion)
- `NEXT_PUBLIC_SNAPCHAT_PIXEL_ID`

See `.env.example`. After changing `NEXT_PUBLIC_*` values, rebuild the Next.js app.

## How to test

1. Open the site in a fresh browser profile and click **Accept all**.
2. **Meta Pixel Helper**: confirm `PageView`. Open a course page and confirm `ViewContent`. Click WhatsApp or a phone link and confirm `Contact`. Submit a lead form and confirm `Lead` once; reload `/thank-you` and confirm `Lead` does not fire again.
3. **GA4 DebugView**: enable debug mode (`?debug_mode=true` or the GA Debugger extension). Confirm `view_item`, `whatsapp_click`, `phone_click`, and `generate_lead`.
4. **GTM Preview**: the same actions should appear as `dataLayer` events named `view_item`, `whatsapp_click`, `phone_click`, and `generate_lead`.
5. Click **Essential only** in a fresh profile: Meta Pixel Helper should not show the pixel, and GTM/GA4 should report denied consent.
