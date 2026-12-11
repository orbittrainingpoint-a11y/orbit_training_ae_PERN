const KEY = process.env.BING_INDEXNOW_KEY;
const SITE_URL = process.env.SITE_URL;

/**
 * Pings Bing's IndexNow endpoint so new/updated URLs are picked up quickly.
 * Fire-and-forget: a failure here must never block a content save.
 */
async function pingIndexNow(path) {
  if (!KEY || !SITE_URL) return;
  const url = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  try {
    await fetch(
      `https://www.bing.com/indexnow?url=${encodeURIComponent(url)}&key=${KEY}`,
      { method: 'GET' }
    );
  } catch (err) {
    console.error('IndexNow ping failed:', err.message);
  }
}

module.exports = { pingIndexNow };
