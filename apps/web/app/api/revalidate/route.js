import { revalidatePath, revalidateTag } from 'next/cache';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret');
  const path = searchParams.get('path');
  const tag = searchParams.get('tag');

  if (secret !== process.env.REVALIDATE_SECRET) {
    return Response.json({ error: 'Invalid secret' }, { status: 401 });
  }
  if (!path && !tag) {
    return Response.json({ error: 'Missing path or tag' }, { status: 400 });
  }

  if (path) revalidatePath(path);
  // expire: 0 — the next request re-fetches instead of serving stale data (an admin save must show at once).
  if (tag) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: true, path, tag });
}
