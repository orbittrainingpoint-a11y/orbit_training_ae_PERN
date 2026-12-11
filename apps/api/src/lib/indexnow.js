const KEY = process.env.BING_INDEXNOW_KEY;
const SITE_URL = process.env.SITE_URL;

/**
 * IndexNow: tells Bing (and Yandex, Seznam, Naver — they share submissions via
 * api.indexnow.org) that URLs changed. The key file must be served at
 * <SITE_URL>/<KEY>.txt (apps/web/public) or every submission is rejected with 403.
 * Fire-and-forget: a failure here must never block a content save.
 */
async function submitIndexNow(paths) {
  if (!KEY || !SITE_URL || !paths?.length) return null;
  const { host } = new URL(SITE_URL);
  const urlList = paths.map((p) => (/^https?:/.test(p) ? p : `${SITE_URL}${p.startsWith('/') ? p : `/${p}`}`));
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key: KEY, keyLocation: `${SITE_URL}/${KEY}.txt`, urlList: urlList.slice(0, 10000) }),
    });
    if (res.status >= 300) console.error(`IndexNow rejected (${res.status}) for ${urlList.length} URL(s)`);
    return res.status;
  } catch (err) {
    console.error('IndexNow ping failed:', err.message);
    return null;
  }
}

const pingIndexNow = (path) => submitIndexNow([path]);

module.exports = { pingIndexNow, submitIndexNow };
