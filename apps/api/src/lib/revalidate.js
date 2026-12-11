const WEB_URL = process.env.WEB_URL || 'http://localhost:3000';
const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET || 'orbit-dev-revalidate-secret';

/**
 * Tells the Next.js app to drop its ISR cache for a path, so edits show up
 * immediately instead of waiting for the next scheduled revalidation.
 */
async function revalidatePath(path) {
  try {
    await fetch(`${WEB_URL}/api/revalidate?secret=${REVALIDATE_SECRET}&path=${encodeURIComponent(path)}`);
  } catch (err) {
    console.error('Revalidate call failed:', err.message);
  }
}

// For content that doesn't map to one path — the mega-menu renders in the root
// layout, so every route would need busting; a cache tag covers all of them in
// one call instead of enumerating every page.
async function revalidateTag(tag) {
  try {
    await fetch(`${WEB_URL}/api/revalidate?secret=${REVALIDATE_SECRET}&tag=${encodeURIComponent(tag)}`);
  } catch (err) {
    console.error('Revalidate call failed:', err.message);
  }
}

module.exports = { revalidatePath, revalidateTag };
