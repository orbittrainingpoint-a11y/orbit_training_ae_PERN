const WEB_URL = process.env.WEB_URL || 'http://localhost:3000';
const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET || 'orbit-dev-revalidate-secret';

/**
 * Tells the Next.js app to drop its ISR cache for a path, so edits show up
 * immediately instead of waiting for the next scheduled revalidation.
 */
async function callRevalidate(query) {
  try {
    const res = await fetch(`${WEB_URL}/api/revalidate?secret=${encodeURIComponent(REVALIDATE_SECRET)}&${query}`);
    if (!res.ok) console.error(`Revalidate rejected (${res.status}) for ${query}`);
    return res.status;
  } catch (err) {
    console.error('Revalidate call failed:', err.message);
    return null;
  }
}

const revalidatePath = (path) => callRevalidate(`path=${encodeURIComponent(path)}`);

// For content that doesn't map to one path — the mega-menu renders in the root
// layout, so every route would need busting; a cache tag covers all of them in
// one call instead of enumerating every page.
const revalidateTag = (tag) => callRevalidate(`tag=${encodeURIComponent(tag)}`);

module.exports = { revalidatePath, revalidateTag };
