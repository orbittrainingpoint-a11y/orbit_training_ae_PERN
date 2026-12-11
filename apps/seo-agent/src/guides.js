// Static guidance written into the workbook. Kept separate so it can be edited without touching code.

const GEMINI_GUIDE = [
  ['How Gemini / Google AI Overviews pick sources', ''],
  ['1. It is still Google Search', 'Gemini and AI Overviews/AI Mode ground answers in the Google index. A page that does not rank in the top ~20 organically is rarely cited. Classic SEO (indexing, relevance, links, E-E-A-T) is the entry ticket.'],
  ['2. Passage-level answers', 'Google extracts self-contained passages. Each H2 section should open with a 40–60 word direct answer, then detail. Example: "How long is the AutoCAD course in Dubai? Orbit\'s AutoCAD course is 40 hours over 4–5 weeks, weekday or weekend batches in Al Barsha or live online."'],
  ['3. Question-shaped headings', 'Use the exact questions people type/speak: "What is…", "How much does … cost in Dubai", "Is … worth it", "Which is better, Revit or AutoCAD", "Who should take…". Put them in H2/H3, not only in an accordion.'],
  ['4. Facts AI can quote', 'Concrete, verifiable numbers win citations: hours, modules, fee (AED), batch size, certificate issuer, software version, students trained, Google rating, UAE salary range with source. Vague marketing text is skipped.'],
  ['5. Tables & lists', '"Course at a glance" table (duration, mode, schedule, fee, certificate, prerequisites), curriculum as an ordered list, comparison tables (e.g. Revit vs AutoCAD, online vs classroom). These are lifted almost verbatim into AI answers.'],
  ['6. Entity clarity', 'Consistent NAP (Orbit Training Center, Al Barsha, Dubai, +971…), Organization/LocalBusiness schema with sameAs (Google Business Profile, LinkedIn, Facebook, Instagram, YouTube), Course schema with provider. Gemini resolves "Orbit Training" as one entity across the web.'],
  ['7. E-E-A-T', 'Named trainers with photos, years of experience and certifications (Autodesk Certified Instructor etc.); real student reviews; KHDA approval/permit; dated "last updated" stamps; author bios on blogs.'],
  ['8. Off-site mentions', 'AI systems weigh brand mentions on trusted third-party sites: Google reviews (volume + recency), Edarabia, Bayt, Reddit/Quora answers, LinkedIn posts, YouTube course previews, local news/PR. Competitors (Edoxi, Zabeel) have many directory + review mentions.'],
  ['9. Freshness', 'Update top course pages monthly (new batch dates, software version, fee). AI Overviews favour recently updated pages for "2026" and price queries.'],
  ['10. Crawl access', 'Already done: robots.txt allows Googlebot, Google-Extended, GPTBot, ClaudeBot, PerplexityBot etc.; llms.txt + sitemaps live. Keep server-rendered HTML (Next.js SSR) — no content hidden behind JS-only tabs.'],
  ['11. Arabic AI answers', 'Gemini answers Arabic queries from Arabic pages. Fully translated Arabic pages with Arabic question headings ("كم مدة دورة اوتوكاد في دبي؟") and Arabic FAQ are needed to appear for Arabic prompts.'],
  ['12. Measure', 'Track: GSC impressions for question queries, "AI Overview" presence via SerpAPI (Rankings sheet), referral traffic from gemini.google.com / chatgpt.com / perplexity.ai in GA4, and leads with AI referrer (already captured in the leads table).'],
];

const AUTOMATION = [
  ['What runs', 'The SEO agent (apps/seo-agent) runs on the VPS every Monday 07:00 Dubai time via cron.'],
  ['Step 1 — Crawl', 'Reads all 4 sitemaps (~650 URLs) and fetches every page like Googlebot would (server-rendered HTML).'],
  ['Step 2 — Analyse', 'Per page: title/meta/canonical, H1–H6 outline, heading skips & duplicates, word count, unique (non-template) content %, lists/tables/FAQ, images/alt, internal links, schema, E-E-A-T signals (trainer, certificate, reviews, price, duration), local signals, keyword placement, Arabic quality, AI-readiness. Scores 0–100.'],
  ['Step 3 — Site-wide checks', 'Duplicate titles/meta/H1, headings repeated across pages, near-duplicate pages (MinHash), keyword cannibalisation, orphan pages and contextual-link coverage.'],
  ['Step 4 — Competitors', 'Reads each competitor\'s sitemap, finds their page for each of the 30 priority courses, fetches it politely (robots.txt respected, 1 request every ~0.6 s, identified as OrbitSEOAudit), scores it the same way, and lists the topics/terms they cover that we do not.'],
  ['Step 5 — Rankings', 'If configured: Google Search Console API (real positions, clicks, impressions for every query/page — free) and/or SerpAPI (live google.ae results incl. competitor positions and AI Overview presence — paid).'],
  ['Step 6 — Report', 'Builds this Excel workbook, compares with last week (score/issue deltas), saves it on the server (apps/seo-agent/reports) and emails it to SEO_REPORT_TO.'],
  ['Enable live Google ranks (free)', 'Google Cloud console → create project → enable "Google Search Console API" → create a Service Account → create JSON key → upload to /root/orbit-gsc.json. In Search Console → Settings → Users and permissions → add the service-account email as "Restricted" user. Then in apps/api/.env set GSC_SERVICE_ACCOUNT_JSON=/root/orbit-gsc.json and GSC_SITE_URL=sc-domain:orbittraining.ae (or https://orbittraining.ae/).'],
  ['Enable competitor SERP positions (paid)', 'Create a SerpAPI account and set SERPAPI_KEY=... in apps/api/.env. 30 courses × EN/AR ≈ 47 searches per weekly run (~200/month). Limit with SERP_MAX_QUERIES.'],
  ['Change recipients', 'SEO_REPORT_TO=a@x.com,b@y.com in apps/api/.env (falls back to LEAD_NOTIFY_TO). Uses the same SMTP settings as lead emails.'],
  ['Add competitors / keywords', 'Edit apps/seo-agent/config.js (competitors list and priorityCourses with EN + Arabic keyword). Commit + deploy; next Monday\'s run picks them up.'],
  ['Run manually', 'ssh to the server → cd /var/www/orbittraining-ae && npm run audit -w @orbit/seo-agent   (or audit:no-email to skip the email).'],
];

const ARABIC_WHY = [
  'Why the Arabic course pages are not ranking (site-wide causes — page-level findings below):',
  '1. New URLs: the 53 pages moved from WordPress (/ar/... Elementor pages) to /ar/courses/<slug> on 11 Dec 2026. Google has to recrawl and re-evaluate them — expect 4–8 weeks before stable positions. Submit sitemap-courses-ar.xml in Search Console and request indexing for the top 10.',
  '2. Weak internal linking: Arabic pages are linked only from their English twin ("النسخة العربية") and the Arabic sitemap. There is no Arabic hub page (/ar/courses), no Arabic menu and no Arabic blog linking into them, so they get very little PageRank.',
  '3. Mixed-language page chrome: the header, footer, menu, buttons and forms are still English on Arabic pages. Google sees a partially English document; Arabic users bounce.',
  '4. Translation depth: {AR_DEPTH} Google sees a much weaker document for Arabic searchers than for English ones — translate the full detailed description, curriculum, career and FAQ sections.',
  '5. Arabic keyword targeting: titles/H1 must use the phrases Arabic users actually search (e.g. "دورة اوتوكاد في دبي", "كورس ريفيت دبي", "تدريب بريمافيرا"). Add Arabic question headings and Arabic FAQ answers.',
  '6. No Arabic off-site signals: no Arabic backlinks, directory listings or Google Business Profile Arabic description. Competitors with Arabic pages (if any) have these.',
  '7. Technical: <html lang> is "en" on Arabic pages (only <main> is lang="ar"); hreflang is correct both ways. Set lang="ar" dir="rtl" on the document root for /ar routes.',
];

module.exports = { GEMINI_GUIDE, AUTOMATION, ARABIC_WHY };
